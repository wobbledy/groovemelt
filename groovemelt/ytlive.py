"""Live, read-only sync from YouTube Music using the signed-in browser session the user saved.

Nothing here writes to the YouTube account.
"""
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta

from . import db, deezer


class SyncProblem(Exception):
    """Something about the connection the user can act on."""


EXPIRED = "YouTube Music didn't accept the saved session. Copy a fresh one under Setup, YouTube Music."


def parse_session(pasted: str) -> str:
    """Accepts a cookie value, request headers, "Copy as cURL" or "Copy as fetch", and keeps only what's needed."""
    text = pasted.strip().replace("^\\^\"", '"').replace('^"', '"').replace("^%^", "%").replace("^%", "%")
    cookie = None
    for pattern in (
        r"""(?:-b|--cookie)\s+\$?(['"])(.*?)\1""",               # curl -b '...'
        r"""-H\s+\$?(['"])cookie:\s*(.*?)\1""",                  # curl -H 'cookie: ...'
        r"""(["'])cookie\1\s*:\s*["'](.*?)["']\s*[,}\n]""",      # fetch / JSON
    ):
        found = re.search(pattern, text, re.I | re.S)
        if found:
            cookie = found.group(2)
            break
    if cookie is None:
        found = re.search(r"^cookie:?[ \t]*\n?[ \t]*(\S.*)$", text, re.I | re.M)
        cookie = found.group(1) if found else (text if "\n" not in text and "=" in text else None)
    if not cookie or "__Secure-3PAPISID=" not in cookie:
        raise SyncProblem(
            "That doesn't include a signed-in YouTube Music session. Sign in at music.youtube.com, "
            "then copy a request named browse and paste all of it."
        )
    user = re.search(r"""x-goog-authuser["']?\s*:?\s*["']?\s*(\d+)""", text, re.I)
    return json.dumps({
        "cookie": cookie.replace("\r", "").replace("\n", "").strip(),
        "x-goog-authuser": user.group(1) if user else "0",
        "authorization": "SAPISIDHASH",  # ytmusicapi works this out again for every request
        "origin": "https://music.youtube.com",
        "content-type": "application/json",
        "content-encoding": "gzip",
        "accept": "*/*",
        "accept-encoding": "gzip, deflate",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0",
    })


def client(session: str):
    from ytmusicapi import YTMusic

    return YTMusic(session)


def _call(function, *args, **kwargs):
    try:
        return function(*args, **kwargs)
    except Exception as error:
        text = str(error)
        if any(sign in text for sign in ("401", "403", "Unauthorized", "Sign in", "sign in")):
            raise SyncProblem(EXPIRED) from error
        raise


def _add_track(con, track, liked=False):
    if not track.get("title"):
        return None
    album = track.get("album") or {}
    thumbs = track.get("thumbnails") or []
    return db.upsert_song(
        con,
        title=track["title"],
        artists=[a.get("name") or "" for a in track.get("artists") or []],
        video_id=track.get("videoId"),
        album=(album.get("name") if isinstance(album, dict) else album) or "",
        duration=track.get("duration_seconds"),
        thumb=re.sub(r"=w\d+-h\d+", "=w360-h360", thumbs[-1]["url"]) if thumbs else None,
        rank=3,
        liked=liked,
        upload=not album,
    )


def sync(session: str, progress=lambda text: None, api=None) -> dict:
    api = api or client(session)
    progress("Reading liked songs")
    liked = _call(api.get_liked_songs, limit=None)["tracks"]
    with db.writing() as con:
        before = con.execute("SELECT COUNT(*) c FROM songs").fetchone()["c"]
        if liked:  # An empty answer is more often a hiccup than someone unliking everything.
            con.execute("UPDATE songs SET yt_liked=0")
        for track in liked:
            _add_track(con, track, liked=True)

    progress("Reading playlists")
    seen, problems = [], []
    with db.reading() as con:
        unwanted = {r["yt_id"] for r in con.execute("SELECT yt_id FROM deleted_playlists")}
    for summary in _call(api.get_library_playlists, limit=None):
        yt_id, title = summary.get("playlistId"), summary.get("title") or "Untitled"
        if not yt_id or yt_id in ("LM", "SE") or yt_id in unwanted:
            continue
        seen.append(yt_id)
        progress(f"Reading playlist {title}")
        try:
            tracks = _call(api.get_playlist, yt_id, limit=None)["tracks"]
        except SyncProblem:
            raise
        except Exception:
            problems.append(title)
            continue
        with db.writing() as con:
            row = con.execute("SELECT id FROM playlists WHERE yt_id=?", (yt_id,)).fetchone()
            if row:
                playlist = row["id"]
                con.execute("UPDATE playlists SET name=? WHERE id=?", (title, playlist))
                con.execute("DELETE FROM playlist_songs WHERE playlist_id=?", (playlist,))
            else:
                playlist = con.execute(
                    "INSERT INTO playlists(name, kind, yt_id, created_at) VALUES(?,'youtube',?,?)",
                    (title, yt_id, db.now_iso()),
                ).lastrowid
            for position, track in enumerate(tracks):
                song = _add_track(con, track)
                if song:
                    con.execute("INSERT OR IGNORE INTO playlist_songs VALUES(?,?,?)", (playlist, song, position))

    progress("Reading recent history")
    today = datetime.now(db.LOCAL_TZ).replace(hour=12, minute=0, second=0, microsecond=0)
    days = {"Today": today, "Yesterday": today - timedelta(days=1)}
    logged = 0
    history = _call(api.get_history)
    with db.writing() as con:
        for track in history:
            song = _add_track(con, track)
            when = days.get(track.get("played"))
            if not song or not when:
                continue  # Older groups such as "This week" don't say which day.
            day = db.local_day(when)
            if not con.execute("SELECT 1 FROM plays WHERE song_id=? AND day=?", (song, day)).fetchone():
                con.execute(
                    "INSERT OR IGNORE INTO plays(song_id, played_at, day, source) VALUES(?,?,?,'live')",
                    (song, db.to_iso(when), day),
                )
                logged += 1
        # Playlists removed on YouTube Music go away here too. Copies the user made are separate and stay.
        if seen:
            marks = ",".join("?" * len(seen))
            con.execute(f"DELETE FROM playlists WHERE kind='youtube' AND yt_id NOT IN ({marks})", seen)
        db.recount(con)
        after = con.execute("SELECT COUNT(*) c FROM songs").fetchone()["c"]
        db.set_setting(con, "yt_last_sync", db.now_iso())
    return {
        "liked": len(liked), "playlists": len(seen), "songs_added": after - before, "plays_added": logged,
        "unreadable_playlists": problems,
    }


OTHER_VERSION = re.compile(r"\b(live|remix|cover|karaoke|instrumental|acoustic|slowed|sped|nightcore|reverb|8d|reaction|tribute|edit|mix)\b", re.I)


def alternates(video_id, title, artist, limit=4) -> list[str]:
    """Other uploads of the same song, for when YouTube won't let one play outside its own site. Album versions first."""
    from ytmusicapi import YTMusic

    client, wanted = YTMusic(), {db.artist_key(n) for n in deezer.names(artist)}
    kind, out = {w.lower() for w in OTHER_VERSION.findall(title)}, []
    for which in ("songs", "videos"):
        for track in client.search(f"{title} {artist}", filter=which, limit=12):
            names = [a["name"] for a in track.get("artists") or [] if a.get("name")]
            name, names = db.tidy(track.get("title") or "", names) if which == "videos" else (track.get("title") or "", names)
            if (
                track.get("videoId") and track["videoId"] != video_id and track["videoId"] not in out
                and deezer.bare(name) == deezer.bare(title) and wanted & {db.artist_key(n) for n in names}
                and {w.lower() for w in OTHER_VERSION.findall(track.get("title") or "")} == kind
            ):
                out.append(track["videoId"])
    return out[:limit]


def look_up(client, title, artist) -> dict | None:
    """The catalogue version of a song: the same title by the same artist, or None. An album version beats a live one."""
    wanted, asked = {db.artist_key(n) for n in deezer.names(artist)}, {w.lower() for w in OTHER_VERSION.findall(title)}
    good = []
    for track in client.search(f"{title} {artist}", filter="songs", limit=20):
        names = [a["name"] for a in track.get("artists") or [] if a.get("name")]
        name, full = deezer.bare(track.get("title") or ""), track.get("title") or ""
        if not track.get("videoId") or not wanted & {k for n in names for k in map(db.artist_key, deezer.names(n))}:
            continue
        ours = deezer.bare(title)
        if name != ours and not (len(ours) > 3 and name.startswith(ours + " ")):
            continue
        extra = {w.lower() for w in OTHER_VERSION.findall(full)}
        if asked - extra:  # asked for a remix, and this isn't it
            continue
        good.append((name != ours, len(extra - asked), len(good), track, names))
    if not good:
        return None
    *_, track, names = min(good, key=lambda g: g[:3])
    thumbs = track.get("thumbnails") or []
    return {"title": track["title"], "artists": names, "video_id": track["videoId"], "album": (track.get("album") or {}).get("name") or "",
            "duration": track.get("duration_seconds"), "thumb": thumbs[-1]["url"] if thumbs else None}


_radio_cache, _radio_pool = {}, ThreadPoolExecutor(2, "radio")


def _read_radio(video_id):
    from ytmusicapi import YTMusic

    # Signed out on purpose, so building mixes never touches the account or its recommendations.
    tracks = YTMusic().get_watch_playlist(videoId=video_id, radio=True, limit=50)["tracks"]
    out = []
    for track in tracks:
        if not track.get("videoId") or track["videoId"] == video_id or not track.get("title"):
            continue
        artists = [a["name"] for a in track.get("artists") or [] if a.get("name") and not db.VIEW_COUNT.match(a["name"])]
        title, artists = db.tidy(track["title"], artists) if not track.get("album") else (db.clean_title(track["title"]), artists)
        thumbs = track.get("thumbnail") or []
        minutes = [int(p) for p in (track.get("length") or "").split(":") if p.isdigit()]
        out.append({
            "video_id": track["videoId"], "title": title, "artists": artists, "album": (track.get("album") or {}).get("name") or "",
            "duration": sum(p * 60 ** i for i, p in enumerate(reversed(minutes))) or None,
            "thumb": re.sub(r"=w\d+-h\d+", "=w360-h360", thumbs[-1]["url"]) if thumbs else None,
        })
    return out


def radio(video_id, wait=7) -> list[dict]:
    """YouTube Music's own suggestions for a song, or an empty list if they don't arrive in time."""
    saved = _radio_cache.get(video_id)
    if saved and time.monotonic() - saved[0] < 3600:
        return saved[1]
    try:
        tracks = _radio_pool.submit(_read_radio, video_id).result(wait)
    except Exception as error:
        print(f"Radio for {video_id}: {error!r}", flush=True)
        return []
    if len(_radio_cache) > 200:
        _radio_cache.clear()
    _radio_cache[video_id] = (time.monotonic(), tracks)
    return tracks
