"""Finding songs: library filters, playlists that fill themselves, the rating queue and stats."""
import json
import random
from datetime import date, timedelta
from pathlib import Path

from . import db

SONG_COLUMNS = (
    "s.id, s.video_id, s.title, s.artist, s.album, s.duration, s.thumb, s.rating, s.favorite, s.yt_liked,"
    " s.note, s.plays, s.last_played, s.first_played, s.genre_user<>'' AS genre_is_mine,"
    " CASE WHEN s.genre_user<>'' THEN s.genre_user ELSE s.genre_auto END AS genre,"
    " (SELECT group_concat(tag_id) FROM song_tags t WHERE t.song_id=s.id) AS tags"
)
GENRE = "(CASE WHEN s.genre_user<>'' THEN s.genre_user ELSE s.genre_auto END)"
SORTS = {
    "plays": "s.plays DESC, s.title COLLATE NOCASE",
    "recent": "s.last_played IS NULL, s.last_played DESC, s.id DESC",
    "added": "s.created_at DESC, s.id DESC",
    "rating": "s.rating DESC, s.favorite DESC, s.plays DESC",
    "title": "s.title COLLATE NOCASE",
    "artist": "s.artist COLLATE NOCASE, s.album COLLATE NOCASE, s.title COLLATE NOCASE",
    "forgotten": "s.last_played IS NULL, s.last_played, s.id",
    "shuffle": "s.id",
}


def to_dict(row):
    song = dict(row)
    song["tags"] = [int(t) for t in song["tags"].split(",")] if song.get("tags") else []
    return song


def _ints(values):
    return [int(v) for v in values or []]


def where(rules):
    """Turns filter rules into SQL. The library screen and self-filling playlists share these."""
    parts, args = [], []
    text = (rules.get("q") or "").strip()
    for word in text.split():
        escaped = word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        parts.append("(s.title LIKE ? ESCAPE '\\' OR s.artist LIKE ? ESCAPE '\\' OR s.album LIKE ? ESCAPE '\\')")
        args += [f"%{escaped}%"] * 3
    tags = _ints(rules.get("tags"))
    if tags:
        marks = ",".join("?" * len(tags))
        if rules.get("tags_all"):
            parts.append(f"(SELECT COUNT(*) FROM song_tags t WHERE t.song_id=s.id AND t.tag_id IN ({marks}))=?")
            args += [*tags, len(tags)]
        else:
            parts.append(f"EXISTS(SELECT 1 FROM song_tags t WHERE t.song_id=s.id AND t.tag_id IN ({marks}))")
            args += tags
    if rules.get("untagged"):
        parts.append("NOT EXISTS(SELECT 1 FROM song_tags t WHERE t.song_id=s.id)")
    genres = [str(g) for g in rules.get("genres") or []]
    if genres:
        parts.append(f"{GENRE} IN ({','.join('?' * len(genres))})")
        args += ["" if g == "(none)" else g for g in genres]
    if rules.get("min_rating"):
        parts.append("s.rating>=?")
        args.append(int(rules["min_rating"]))
    if rules.get("unrated"):
        parts.append("s.rating=0")
    if rules.get("favorite"):
        parts.append("s.favorite=1")
    if rules.get("liked"):
        parts.append("s.yt_liked=1")
    if rules.get("min_plays"):
        parts.append("s.plays>=?")
        args.append(int(rules["min_plays"]))
    if rules.get("not_played_days"):
        parts.append("(s.last_played IS NULL OR s.last_played < strftime('%Y-%m-%dT%H:%M:%SZ','now',?))")
        args.append(f"-{int(rules['not_played_days'])} days")
    if rules.get("played_from") and rules.get("played_to"):
        parts.append("EXISTS(SELECT 1 FROM plays p WHERE p.song_id=s.id AND p.day BETWEEN ? AND ?)")
        args += [str(rules["played_from"]), str(rules["played_to"])]
    if rules.get("artist_key"):
        parts.append("s.artist_key=?")
        args.append(rules["artist_key"])
    return " AND ".join(parts) or "1=1", args


def search(con, rules, sort="plays", limit=100, offset=0):
    condition, args = where(rules)
    total = con.execute(f"SELECT COUNT(*) c FROM songs s WHERE {condition}", args).fetchone()["c"]
    columns, order, extra = SONG_COLUMNS, SORTS.get(sort, SORTS["plays"]), ()
    if rules.get("played_from") and rules.get("played_to"):  # count only the plays inside those dates
        columns += ", (SELECT COUNT(*) FROM plays p WHERE p.song_id=s.id AND p.day BETWEEN ? AND ?) AS period_plays"
        extra = (str(rules["played_from"]), str(rules["played_to"]))
        order = "period_plays DESC, s.title COLLATE NOCASE" if sort == "plays" else order
    rows = con.execute(
        f"SELECT {columns} FROM songs s WHERE {condition} ORDER BY {order} LIMIT ? OFFSET ?", (*extra, *args, limit, offset)
    ).fetchall()
    return total, [to_dict(r) for r in rows]


def get_song(con, song_id):
    row = con.execute(f"SELECT {SONG_COLUMNS} FROM songs s WHERE s.id=?", (song_id,)).fetchone()
    return to_dict(row) if row else None


def playlist_songs(con, playlist):
    if playlist["kind"] != "smart":
        rows = con.execute(
            f"SELECT {SONG_COLUMNS} FROM playlist_songs p JOIN songs s ON s.id=p.song_id WHERE p.playlist_id=?"
            " ORDER BY p.position", (playlist["id"],)
        ).fetchall()
        return [to_dict(r) for r in rows]
    rules = json.loads(playlist["rules"])
    limit = max(1, min(int(rules.get("limit") or 100), 1000))
    if rules.get("sort", "shuffle") != "shuffle":
        return search(con, rules, rules["sort"], limit)[1]
    # The order comes from a stored seed, so what's on screen is exactly what gets played or sent.
    condition, args = where(rules)
    ids = [r["id"] for r in con.execute(f"SELECT s.id FROM songs s WHERE {condition} ORDER BY s.id", args)]
    random.Random(playlist["seed"]).shuffle(ids)
    ids = ids[:limit]
    found = {}
    for start in range(0, len(ids), 500):
        chunk = ids[start:start + 500]
        for row in con.execute(f"SELECT {SONG_COLUMNS} FROM songs s WHERE s.id IN ({','.join('?' * len(chunk))})", chunk):
            found[row["id"]] = to_dict(row)
    return [found[i] for i in ids]


QUEUES = {
    "most_played": ("1=1", "s.plays DESC, s.id"),
    "liked": ("s.yt_liked=1", "s.plays DESC, s.id"),
    "recent": ("s.last_played IS NOT NULL", "s.last_played DESC"),
    # Songs you haven't rated by artists you rate highly.
    "likely": (
        "s.artist_key IN (SELECT artist_key FROM songs WHERE rating>0 GROUP BY artist_key HAVING AVG(rating)>=3.8)",
        "(SELECT AVG(rating) FROM songs r WHERE r.artist_key=s.artist_key AND r.rating>0) DESC, s.plays DESC, s.id",
    ),
}


def rating_queue(con, mode, limit=12):
    condition, order = QUEUES.get(mode, QUEUES["most_played"])
    base = f"s.rating=0 AND {condition}"
    # Skipped songs come back after two weeks.
    fresh = f"{base} AND (s.skipped_at IS NULL OR s.skipped_at < strftime('%Y-%m-%dT%H:%M:%SZ','now','-14 days'))"
    rows = con.execute(f"SELECT {SONG_COLUMNS} FROM songs s WHERE {fresh} ORDER BY {order} LIMIT ?", (limit,)).fetchall()
    left = con.execute(f"SELECT COUNT(*) c FROM songs s WHERE {fresh}").fetchone()["c"]
    rated = con.execute("SELECT COUNT(*) c FROM songs WHERE rating>0").fetchone()["c"]
    return {"songs": [to_dict(r) for r in rows], "left": left, "rated": rated}


def home(con, today=None):
    """What to put on the front page: a few crates of songs to flip through, each with a reason to be there."""
    today = today or date.today()
    playable, seen, crates = "s.video_id IS NOT NULL AND s.rating<>1", set(), []
    dice = random.Random(today.toordinal())  # the page holds still all day, and is fresh tomorrow

    def crate(key, name, condition, order="s.plays DESC", args=(), count=14, shuffle=0, least=4):
        rows = con.execute(
            f"SELECT {SONG_COLUMNS} FROM songs s WHERE {playable} AND {condition} ORDER BY {order} LIMIT ?",
            (*args, max(shuffle, count + len(seen))),
        ).fetchall()
        songs = [to_dict(r) for r in rows if r["id"] not in seen]
        if shuffle:
            dice.shuffle(songs)
        artists, picked = {}, []
        for song in songs:  # no more than two songs by one artist in a crate
            if artists.setdefault(song["artist"], 0) < 2:
                artists[song["artist"]] += 1
                picked.append(song)
        if len(picked) >= least:
            crates.append({"key": key, "name": name, "songs": picked[:count]})
            seen.update(s["id"] for s in picked[:count])

    latest = con.execute(f"SELECT {SONG_COLUMNS} FROM songs s WHERE {playable} AND s.last_played IS NOT NULL ORDER BY s.last_played DESC LIMIT 1").fetchone()
    if latest:
        seen.add(latest["id"])
    crate("recent", "Played recently", "s.last_played IS NOT NULL", "s.last_played DESC")
    since = (today - timedelta(days=60)).isoformat()
    lately = "(SELECT COUNT(*) FROM plays p WHERE p.song_id=s.id AND p.day>=?)"
    crate("repeat", "On repeat", f"{lately}>=3", f"{lately} DESC", (since, since))
    crate("loved", "Your favorites", "(s.rating>=4 OR s.favorite=1)", shuffle=80)
    long_ago = (today - timedelta(days=120)).isoformat()
    crate("forgotten", "You used to play these", "s.plays>=4 AND s.last_played<?", args=(long_ago,), shuffle=90)
    for row in con.execute(
        f"SELECT {GENRE} name, SUM(s.plays) plays FROM songs s WHERE {GENRE} NOT IN ('', 'Soundtrack', 'Comedy') GROUP BY 1"
        " HAVING COUNT(*)>=8 ORDER BY plays DESC LIMIT 4").fetchall():
        crate(f"genre:{row['name']}", row["name"], f"{GENRE}=?", args=(row["name"],), shuffle=70, least=6)
    if not crates:
        crate("all", "Your songs", "1=1", least=1)
    return {"latest": to_dict(latest) if latest else None, "crates": crates}


def feel(con, song_id):
    """How a song moves, for the visualizers: tempo, and bass, brightness and punch from 0 to 1. Empty if it's not known yet."""
    row = con.execute("SELECT tempo, sound FROM song_traits WHERE song_id=? AND sound IS NOT NULL", (song_id,)).fetchone()
    if not row:
        return {}
    sound = json.loads(row["sound"])
    level = lambda i, low, high: round(max(0.0, min(1.0, (sound[i] - low) / (high - low))), 3)
    return {"tempo": row["tempo"], "bright": level(7, 10.4, 11.8), "bass": level(9, 0.15, 0.8), "punch": level(11, 0.9, 2.0)}


def timeline(con):
    """Plays on each day that has any, oldest first."""
    return [[r["day"], r["plays"]] for r in con.execute("SELECT day, COUNT(*) plays FROM plays GROUP BY day ORDER BY day")]


def stats(con, start=None, end=None):
    """What was played between two days, both included. Leaving them out covers everything."""
    start, end = start or "0001-01-01", end or "9999-12-31"
    args = (start, end)
    joined = "FROM plays p JOIN songs s ON s.id=p.song_id WHERE p.day BETWEEN ? AND ?"
    totals = dict(con.execute(
        f"SELECT COUNT(*) plays, COUNT(DISTINCT p.song_id) songs, COUNT(DISTINCT s.artist_key) artists {joined}", args
    ).fetchone())
    totals["new_songs"] = con.execute(
        "SELECT COUNT(*) c FROM (SELECT MIN(day) first FROM plays GROUP BY song_id) WHERE first BETWEEN ? AND ?", args
    ).fetchone()["c"]
    first_day = con.execute("SELECT MIN(day) d FROM plays").fetchone()["d"]
    previous = None
    if first_day and start > "0001-01-01" and end < "9999-12-31":
        length = date.fromisoformat(end) - date.fromisoformat(start) + timedelta(days=1)
        before = (date.fromisoformat(start) - length).isoformat()
        if before >= first_day:  # only compare with a stretch the history fully covers
            previous = con.execute(
                "SELECT COUNT(*) c FROM plays WHERE day>=? AND day<?", (before, start)
            ).fetchone()["c"]
    artists = [dict(r) for r in con.execute(
        f"SELECT s.artist_key, MIN(CASE WHEN instr(s.artist, ', ')=0 THEN s.artist END) name, MIN(s.artist) fallback,"
        f" COUNT(*) plays, COUNT(DISTINCT s.id) songs,"
        f" (SELECT ROUND(AVG(rating),1) FROM songs r WHERE r.artist_key=s.artist_key AND rating>0) rating"
        f" {joined} AND s.artist_key<>'unknown' GROUP BY s.artist_key ORDER BY plays DESC, name LIMIT 10", args)]
    for artist in artists:  # shown with the cover of their most played song in this stretch
        artist.update(con.execute(
            f"SELECT s.thumb, s.video_id {joined} AND s.artist_key=? GROUP BY s.id ORDER BY COUNT(*) DESC LIMIT 1",
            (*args, artist["artist_key"])).fetchone())
    return {
        "totals": totals,
        "previous": previous,
        "artists": artists,
        "songs": [to_dict(r) for r in con.execute(
            f"SELECT {SONG_COLUMNS}, COUNT(*) period_plays {joined} GROUP BY s.id ORDER BY period_plays DESC, s.title LIMIT 20", args)],
        "genres": [dict(r) for r in con.execute(
            f"SELECT {GENRE} name, COUNT(*) plays {joined} GROUP BY 1 ORDER BY plays DESC", args)],
    }


# ---------- playlists from a file ----------

PLAYLIST_FILE = "new-playlists.json"


def add_playlists_from_file():
    """Adds the playlists in data/new-playlists.json: [{"name": ..., "videos": [YouTube video ids]}].

    A name that's already taken is skipped, so existing playlists never change. The file is renamed afterwards.
    """
    path = db.DATA_DIR / PLAYLIST_FILE
    if not path.exists():
        return
    with db.writing() as con:
        for item in json.loads(path.read_text(encoding="utf-8")):
            if con.execute("SELECT 1 FROM playlists WHERE name=? COLLATE NOCASE", (item["name"],)).fetchone():
                continue
            found = [con.execute("SELECT song_id FROM videos WHERE video_id=?", (v,)).fetchone() for v in item["videos"]]
            playlist = con.execute(
                "INSERT INTO playlists(name, kind, rules, created_at) VALUES(?,'manual','{}',?)", (item["name"], db.now_iso())
            ).lastrowid
            con.executemany("INSERT OR IGNORE INTO playlist_songs VALUES(?,?,?)",
                            [(playlist, row["song_id"], n) for n, row in enumerate(found) if row])
            print(f"Added playlist {item['name']}: {sum(map(bool, found))} songs", flush=True)
    path.replace(path.with_name("new-playlists-added.json"))


# ---------- playlists that come with the app ----------

BUNDLED = Path(__file__).parent / "playlists.json"


def add_bundled_playlists(find, stopping=lambda: False):
    """Builds the playlists in playlists.json, once each, by finding every song on YouTube Music.

    find(title, artist) gives the song's details or None, and raises when it can't get through. Then nothing is marked as
    done, so the next start tries again. Deleting one of these playlists keeps it away for good.
    """
    for item in json.loads(BUNDLED.read_text(encoding="utf-8")):
        key = f"bundled:{item['id']}"
        with db.reading() as con:
            if db.get_setting(con, key):
                continue
        found = []
        for title, artist in item["songs"]:
            if stopping():
                return
            track = find(title, artist)
            if track:
                found.append(track)
        if len(found) < len(item["songs"]) / 3:
            raise RuntimeError(f"Only found {len(found)} of {len(item['songs'])} songs for {item['name']}, so it will try again later.")
        with db.writing() as con:
            songs = [db.upsert_song(con, rank=3, **track) for track in found]
            playlist = con.execute(
                "INSERT INTO playlists(name, kind, rules, created_at) VALUES(?,'manual','{}',?)", (item["name"], db.now_iso())).lastrowid
            con.executemany("INSERT OR IGNORE INTO playlist_songs VALUES(?,?,?)", [(playlist, s, n) for n, s in enumerate(songs) if s])
            db.set_setting(con, key, db.now_iso())
        print(f"Added playlist {item['name']}: {len(found)} of {len(item['songs'])} songs", flush=True)
