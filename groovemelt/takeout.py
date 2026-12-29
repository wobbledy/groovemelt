"""Reads a Google Takeout export: listening history (JSON or HTML), playlists and the YouTube Music library."""
import csv
import html
import io
import json
import re
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import PurePosixPath

from . import db

MAX_MEMBER = 800 * 1024 * 1024
VIDEO_ID = re.compile(r"(?:[?&]v=|youtu\.be/|/shorts/)([\w-]{11})")
BARE_ID = re.compile(r"^[\w-]{11}$")
LOOKS_LIKE_MUSIC = re.compile(
    r"official\s+(?:music\s+|lyric\s+|hd\s+)?(?:video|audio|visuali[sz]er)|\(lyrics?\)|\[lyrics?\]|lyric video|"
    r"[\(\[]\s*(?:official|audio|visuali[sz]er)\s*[\)\]]",
    re.I,
)
ZONES = {"UTC": 0, "GMT": 0, "EST": -5, "EDT": -4, "CST": -6, "CDT": -5, "MST": -7, "MDT": -6, "PST": -8, "PDT": -7}


class ImportProblem(Exception):
    """Something about the file the user can act on."""


def import_file(path, filename, progress=lambda text: None) -> dict:
    result = {
        "plays_added": 0, "plays_already_there": 0, "songs_added": 0, "playlists": 0,
        "skipped_videos": 0, "removed_videos": 0,
    }
    with db.reading() as con:
        before = con.execute("SELECT COUNT(*) c FROM songs").fetchone()["c"]
    found = False
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as archive:
            members = [m for m in archive.infolist() if not m.is_dir()]
            # Library first for the cleanest titles, then history, then playlists, which only hold IDs.
            order = {"library": 0, "history_json": 1, "history_html": 1, "playlist": 2}
            members.sort(key=lambda m: order.get(_kind(m.filename), 3))
            for member in members:
                kind = _kind(member.filename)
                if not kind:
                    continue
                if member.file_size > MAX_MEMBER:
                    raise ImportProblem(f"{PurePosixPath(member.filename).name} is too large to import.")
                found = True
                progress(f"Reading {PurePosixPath(member.filename).name}")
                _import_one(kind, member.filename, archive.read(member), result, progress)
    else:
        kind = _kind(filename)
        if not kind and filename.lower().endswith(".csv"):
            kind = "playlist"
        if kind:
            found = True
            with open(path, "rb") as handle:
                _import_one(kind, filename, handle.read(), result, progress)
    if not found:
        raise ImportProblem(
            "No listening history or playlists found in that file. In Takeout, choose YouTube and YouTube Music, "
            "and include history, playlists and music library songs."
        )
    progress("Counting plays")
    with db.writing() as con:
        # Takeout has exact times. Drop our rougher record of the same song on the same day.
        con.execute(
            "DELETE FROM plays WHERE source<>'takeout' AND EXISTS(SELECT 1 FROM plays t WHERE t.source='takeout'"
            " AND t.song_id=plays.song_id AND t.day=plays.day)"
        )
        db.recount(con)
        after = con.execute("SELECT COUNT(*) c FROM songs").fetchone()["c"]
    result["songs_added"] = after - before
    return result


def _kind(name: str):
    path = PurePosixPath(name.replace("\\", "/").lower())
    if path.name == "watch-history.json":
        return "history_json"
    if path.name == "watch-history.html":
        return "history_html"
    if path.suffix == ".csv":
        if "library" in path.name and "song" in path.name:
            return "library"
        if path.parent.name == "playlists" and path.name != "playlists.csv":
            return "playlist"
    return None


def _import_one(kind, name, raw, result, progress):
    text = raw.decode("utf-8-sig", errors="replace")
    if kind == "history_json":
        try:
            entries = json.loads(text)
        except ValueError:
            raise ImportProblem("watch-history.json is damaged or incomplete. Download the export again.") from None
        _import_history(_from_json(entries), result, progress)
    elif kind == "history_html":
        _import_history(_from_html(text), result, progress)
    elif kind == "library":
        _import_library(text)
    elif kind == "playlist":
        _import_playlist(PurePosixPath(name.replace("\\", "/")).stem, text, result)


def _from_json(entries):
    for entry in entries if isinstance(entries, list) else []:
        if any(d.get("name") == "From Google Ads" for d in entry.get("details") or []):
            continue
        subtitles = entry.get("subtitles") or [{}]
        try:
            when = datetime.fromisoformat(entry["time"].replace("Z", "+00:00"))
        except (KeyError, ValueError):
            continue
        title = re.sub(r"^Watched\s+", "", entry.get("title", ""))
        yield entry.get("header") == "YouTube Music", entry.get("titleUrl", ""), title, subtitles[0].get("name", ""), when


_CELL = re.compile(r'<div class="outer-cell.*?(?=<div class="outer-cell|\Z)', re.S)
_HEADER = re.compile(r'mdl-typography--title">(.*?)<', re.S)
_BODY = re.compile(r'mdl-typography--body-1">(.*?)</div>', re.S)
_LINK = re.compile(r'<a href="([^"]+)">(.*?)</a>', re.S)
_DATE = re.compile(r"([A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2}:\d{2} [AP]M) ?([A-Z]{2,4}|GMT[+-]\d{1,2}(?::?\d{2})?)?")


def _from_html(text):
    for cell in _CELL.finditer(text):
        block = cell.group(0)
        body = _BODY.search(block)
        if not body or "From Google Ads" in block:
            continue
        links = [(html.unescape(u), html.unescape(t)) for u, t in _LINK.findall(body.group(1))]
        plain = re.sub(r"[\u00a0\u202f\u2003\s]+", " ", html.unescape(re.sub(r"<[^>]+>", " ", body.group(1))))
        dates = _DATE.findall(plain)
        if not links or not dates:
            continue
        header = _HEADER.search(block)
        yield (
            bool(header) and "YouTube Music" in html.unescape(header.group(1)),
            links[0][0], links[0][1], links[1][1] if len(links) > 1 else "", _html_time(*dates[-1]),
        )


def _html_time(stamp, zone):
    local = datetime.strptime(stamp, "%b %d, %Y, %I:%M:%S %p")
    if zone in ZONES:
        return local.replace(tzinfo=timezone(timedelta(hours=ZONES[zone])))
    offset = re.match(r"GMT([+-])(\d{1,2}):?(\d{2})?", zone or "")
    if offset:
        delta = timedelta(hours=int(offset[2]), minutes=int(offset[3] or 0))
        return local.replace(tzinfo=timezone(delta if offset[1] == "+" else -delta))
    return local.replace(tzinfo=db.LOCAL_TZ)


def _import_history(entries, result, progress):
    with db.writing() as con:
        for number, (is_music, url, title, channel, when) in enumerate(entries, 1):
            if number % 5000 == 0:
                progress(f"Reading history: {number:,} entries")
            match = VIDEO_ID.search(url)
            if not match or not title or title.startswith(("http://", "https://")):
                result["removed_videos"] += 1
                continue
            video_id = match.group(1)
            topic = channel.endswith((" - Topic", "VEVO"))
            if not (is_music or topic or LOOKS_LIKE_MUSIC.search(title)):
                if not con.execute("SELECT 1 FROM videos WHERE video_id=?", (video_id,)).fetchone():
                    result["skipped_videos"] += 1
                    continue
            song_id = db.upsert_song(
                con, title=title, artists=[channel], video_id=video_id, rank=2 if is_music else 1,
                upload=not channel.endswith(" - Topic"),
            )
            if not song_id:  # deleted by the user
                result["deleted_plays"] = result.get("deleted_plays", 0) + 1
                continue
            added = con.execute(
                "INSERT OR IGNORE INTO plays(song_id, played_at, day, source) VALUES(?,?,?,'takeout')",
                (song_id, db.to_iso(when), db.local_day(when)),
            ).rowcount
            result["plays_added" if added else "plays_already_there"] += 1


def _column(header, *names):
    for name in names:
        for index, column in enumerate(header):
            if name in column.strip().lower():
                return index
    return None


def _rows(text):
    rows = [r for r in csv.reader(io.StringIO(text)) if any(c.strip() for c in r)]
    # Older exports put playlist details above the song table, so look for the row that names the ID column.
    for index, row in enumerate(rows):
        if _column(row, "video id", "song url", "video url") is not None:
            return row, rows[index + 1:]
    return None, []


def _video_from(cell):
    cell = cell.strip()
    match = VIDEO_ID.search(cell)
    return match.group(1) if match else (cell if BARE_ID.match(cell) else None)


def _import_library(text):
    header, rows = _rows(text)
    if not header:
        return
    id_col = _column(header, "video id", "song url", "video url")
    title_col, album_col = _column(header, "song title"), _column(header, "album title")
    artist_cols = [i for i, c in enumerate(header) if "artist name" in c.lower()]
    with db.writing() as con:
        for row in rows:
            row = row + [""] * (len(header) - len(row))
            video_id = _video_from(row[id_col])
            title = row[title_col].strip() if title_col is not None else ""
            if video_id and title:
                db.upsert_song(
                    con, title=title, artists=[row[i] for i in artist_cols], video_id=video_id,
                    album=row[album_col] if album_col is not None else "", rank=3,
                )


def _import_playlist(name, text, result):
    header, rows = _rows(text)
    if not header:
        return
    id_col = _column(header, "video id", "video url")
    name = re.sub(r"-videos$", "", name)
    ids = [v for v in (_video_from(r[id_col]) for r in rows if len(r) > id_col) if v]
    if not ids:
        return
    with db.writing() as con:
        songs = []
        for video_id in ids:
            row = con.execute("SELECT song_id FROM videos WHERE video_id=?", (video_id,)).fetchone()
            if row:
                songs.append(row["song_id"])
        # These files hold only IDs. Songs we can't name yet arrive with live sync, so an ID alone never becomes a song.
        result["unnamed_playlist_songs"] = result.get("unnamed_playlist_songs", 0) + len(ids) - len(songs)
        if not songs:
            return
        existing = con.execute(
            "SELECT id, kind FROM playlists WHERE name=? AND kind IN ('youtube','manual')", (name,)
        ).fetchone()
        if existing:
            return  # Live sync or the user already has this one; leave it alone.
        playlist = con.execute(
            "INSERT INTO playlists(name, kind, created_at) VALUES(?,'manual',?)", (name, db.now_iso())
        ).lastrowid
        con.executemany(
            "INSERT OR IGNORE INTO playlist_songs VALUES(?,?,?)", [(playlist, s, i) for i, s in enumerate(songs)]
        )
        result["playlists"] += 1
