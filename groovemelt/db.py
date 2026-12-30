"""SQLite storage: the schema, connections, and matching the same song across different videos."""
import json
import os
import re
import sqlite3
import threading
import unicodedata
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from tzlocal import get_localzone

DATA_DIR = Path(os.environ.get("GROOVEMELT_DATA", "data"))
LOCAL_TZ = ZoneInfo(os.environ["TZ"]) if os.environ.get("TZ") else get_localzone()

# One writer at a time. Reads never wait, because the database runs in WAL mode.
write_lock = threading.RLock()

SCHEMA = """
CREATE TABLE IF NOT EXISTS songs(
  id INTEGER PRIMARY KEY,
  match_key TEXT NOT NULL UNIQUE,
  artist_key TEXT NOT NULL,
  video_id TEXT,
  video_rank INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  artist TEXT NOT NULL DEFAULT '',
  album TEXT NOT NULL DEFAULT '',
  duration INTEGER,
  thumb TEXT,
  genre_auto TEXT NOT NULL DEFAULT '',
  genre_user TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 0,
  favorite INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  yt_liked INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT '',
  plays INTEGER NOT NULL DEFAULT 0,
  first_played TEXT,
  last_played TEXT,
  created_at TEXT NOT NULL,
  rated_at TEXT,
  skipped_at TEXT
);
CREATE INDEX IF NOT EXISTS songs_artist ON songs(artist_key);
CREATE INDEX IF NOT EXISTS songs_plays ON songs(plays);
CREATE TABLE IF NOT EXISTS videos(
  video_id TEXT PRIMARY KEY,
  song_id INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS videos_song ON videos(song_id);
CREATE TABLE IF NOT EXISTS plays(
  id INTEGER PRIMARY KEY,
  song_id INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  played_at TEXT NOT NULL,
  day TEXT NOT NULL,
  source TEXT NOT NULL,
  UNIQUE(song_id, played_at)
);
CREATE INDEX IF NOT EXISTS plays_day ON plays(day);
CREATE TABLE IF NOT EXISTS tags(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, position INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS song_tags(
  song_id INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  tag_id INTEGER NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
  PRIMARY KEY(song_id, tag_id)
);
CREATE INDEX IF NOT EXISTS song_tags_tag ON song_tags(tag_id);
CREATE TABLE IF NOT EXISTS playlists(
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('manual','smart','youtube')),
  rules TEXT NOT NULL DEFAULT '{}',
  seed INTEGER NOT NULL DEFAULT 1,
  yt_id TEXT UNIQUE,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS playlist_songs(
  playlist_id INTEGER NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  song_id INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  PRIMARY KEY(playlist_id, song_id)
);
CREATE TABLE IF NOT EXISTS devices(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, url TEXT NOT NULL, token TEXT NOT NULL,
  log_plays INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS device_playlists(
  device_id INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  playlist_id INTEGER NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  remote_id TEXT NOT NULL, sent_at TEXT NOT NULL,
  PRIMARY KEY(device_id, playlist_id)
);
-- What was learned about each song and artist, for building mixes.
CREATE TABLE IF NOT EXISTS song_traits(
  song_id INTEGER PRIMARY KEY REFERENCES songs(id) ON DELETE CASCADE,
  genres TEXT NOT NULL DEFAULT '[]', tempo REAL, sound TEXT, subjects TEXT, studied_at TEXT NOT NULL
);
-- Songs that Music Discovery added, and the song of yours each one came from.
CREATE TABLE IF NOT EXISTS discoveries(
  song_id INTEGER PRIMARY KEY REFERENCES songs(id) ON DELETE CASCADE, found_at TEXT NOT NULL, because TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS artist_links(artist_key TEXT PRIMARY KEY, related TEXT NOT NULL);
-- What the user deleted. Kept so a sync or import doesn't bring it back, and so it can be put back.
CREATE TABLE IF NOT EXISTS deleted_songs(
  id INTEGER PRIMARY KEY, match_key TEXT NOT NULL, title TEXT NOT NULL, artist TEXT NOT NULL,
  data TEXT NOT NULL, deleted_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS deleted_songs_key ON deleted_songs(match_key);
CREATE TABLE IF NOT EXISTS deleted_videos(
  video_id TEXT PRIMARY KEY, deleted_id INTEGER NOT NULL REFERENCES deleted_songs(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS deleted_playlists(yt_id TEXT PRIMARY KEY, name TEXT NOT NULL, deleted_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""

STARTER_SCENARIOS = ["Driving", "Smoke session", "Workout"]


def now_iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def to_iso(moment: datetime) -> str:
    return moment.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def local_day(moment: datetime) -> str:
    return moment.astimezone(LOCAL_TZ).strftime("%Y-%m-%d")


def connect() -> sqlite3.Connection:
    con = sqlite3.connect(DATA_DIR / "groovemelt.db", timeout=30, check_same_thread=False)
    con.row_factory = sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    con.execute("PRAGMA synchronous=NORMAL")
    return con


@contextmanager
def reading():
    con = connect()
    try:
        yield con
    finally:
        con.close()


@contextmanager
def writing():
    """A transaction that commits when the block finishes and rolls back if it fails."""
    with write_lock:
        con = connect()
        try:
            con.execute("BEGIN IMMEDIATE")
            yield con
            con.commit()
        except BaseException:
            con.rollback()
            raise
        finally:
            con.close()


def init():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    old, new = DATA_DIR / "mymusic.db", DATA_DIR / "groovemelt.db"  # the name before 1.0
    if old.exists() and not new.exists():
        for end in ("", "-wal", "-shm"):
            if Path(f"{old}{end}").exists():
                Path(f"{old}{end}").rename(f"{new}{end}")
    con = connect()
    con.execute("PRAGMA journal_mode=WAL")
    con.executescript(SCHEMA)
    con.close()
    with writing() as con:
        if not get_setting(con, "seeded"):
            for position, name in enumerate(STARTER_SCENARIOS):
                tag = con.execute("INSERT INTO tags(name, position) VALUES(?,?)", (name, position)).lastrowid
                rules = {"tags": [tag], "sort": "shuffle", "limit": 100}
                con.execute(
                    "INSERT INTO playlists(name, kind, rules, created_at) VALUES(?,?,?,?)",
                    (name, "smart", json.dumps(rules), now_iso()),
                )
            rules = {"favorite": True, "sort": "shuffle", "limit": 200}
            con.execute(
                "INSERT INTO playlists(name, kind, rules, created_at) VALUES(?,?,?,?)",
                ("Favorites", "smart", json.dumps(rules), now_iso()),
            )
            set_setting(con, "seeded", "1")
        tidied = get_setting(con, "names_tidied")
    if tidied != NAMES_VERSION:
        with reading() as con:
            if con.execute("SELECT 1 FROM songs LIMIT 1").fetchone():
                copy = sqlite3.connect(DATA_DIR / f"groovemelt-before-names-{NAMES_VERSION}.db")
                con.backup(copy)
                copy.close()
        with writing() as con:
            tidy_library(con, untangle=tidied is None)
            set_setting(con, "names_tidied", NAMES_VERSION)


def get_setting(con, key, default=None):
    row = con.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
    return row["value"] if row else default


def set_setting(con, key, value):
    if value is None:
        con.execute("DELETE FROM settings WHERE key=?", (key,))
    else:
        con.execute("INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", (key, value))


# ---------- recognising the same song ----------

# Packaging words around a title. Remix, live, acoustic and similar stay, since those are different recordings.
_NOISE = (
    r"(?:official|lyrics?|lyric video|audio|video|music video|visuali[sz]er|hd|hq|4k|explicit|clean version|"
    r"with lyrics|full song|m/?v|remaster(?:ed)?(?: \d{4})?|\d{4} remaster(?:ed)?)"
)
_NOISE_GROUP = re.compile(rf"\s*[\(\[]\s*(?:{_NOISE}[\s,/|&+-]*)+(?:version)?\s*[\)\]]", re.I)
_NOISE_TAIL = re.compile(
    r"\s*[-|]\s*(?:official\s+(?:music\s+|lyric\s+)?(?:video|audio)|lyric video|\d{4} remaster(?:ed)?|remaster(?:ed)?(?: \d{4})?)\s*$",
    re.I,
)
_FEAT = re.compile(r"\s*[\(\[]\s*(?:feat\.?|ft\.?|featuring|with)\s+[^\)\]]*[\)\]]", re.I)
_FEAT_TAIL = re.compile(r"\s+(?:feat\.?|ft\.?|featuring)\s+.*$", re.I)


def clean_title(title: str) -> str:
    out = _NOISE_TAIL.sub("", _NOISE_GROUP.sub("", title)).strip(" -|")
    return re.sub(r"\s{2,}", " ", out) or title.strip()


def clean_artist(name: str) -> str:
    name = re.sub(r"\s+-\s+Topic$", "", name.strip())
    if re.search(r"[a-z]VEVO$", name):  # "KendrickLamarVEVO" -> "Kendrick Lamar"
        name = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", name[:-4])
    return name.strip()


# YouTube Music lists a video's view count beside its artists, and it can come through as one.
VIEW_COUNT = re.compile(r"^[\d.,]+\s*[KMB]?\s+(?:views?|plays?)$", re.I)
_VERSION = re.compile(
    r"^(?:live|acoustic|remix|remaster)\b|\b(?:remix|edit|mix|version|flip|rework|bootleg|vip|live|acoustic)$", re.I
)
_DASH = re.compile(r"\s+[-\u2013\u2014]\s+")
NAMES_VERSION = "3"
CORRECTIONS = {k: v for k, v in json.loads(
    (Path(__file__).parent / "corrections.json").read_text(encoding="utf-8")).items() if k != "_about"}


def polish(title: str) -> str:
    """Small, safe touches: drops quotes around the whole name and writes guests one way, "(feat. Name)"."""
    title = re.sub(r"""^["\u201c]([^"\u201c\u201d]+)["\u201d](?=$|\s+(?:feat|ft)\b)|^'([^']+)'$""", lambda m: m[1] or m[2], title).strip()
    title = re.sub(r"([\(\[])\s*(?:feat\.?|ft\.?|featuring)\s+", r"\1feat. ", title, flags=re.I)
    guest = re.search(r"\s+(?:feat\.?|ft\.?|featuring)\s+([^\(\[]+?)(\s*[\(\[].*)?$", title, re.I)
    if guest and title[:guest.start()].count("(") == title[:guest.start()].count(")"):
        title = f"{title[:guest.start()]} (feat. {guest[1]}){guest[2] or ''}"
    return title


def tidy(title: str, artists: list[str]) -> tuple[str, list[str]]:
    title, artists = _untangle(title, artists)
    return polish(title), artists


def _untangle(title: str, artists: list[str]) -> tuple[str, list[str]]:
    """Works out the real title and artist of an uploaded video, such as "Hozier - Too Sweet (Subtronics Flip)"."""
    artists = [clean_artist(a) for a in artists if a and a.strip() and not VIEW_COUNT.match(a.strip())]
    pieces = re.split(r"\s+[|\uff5c]\s+", title.strip())
    if len(pieces) > 1 and artist_key(pieces[0]) in {artist_key(a) for a in artists}:
        pieces = pieces[1:]  # "Passenger | Let Her Go"
    title = clean_title(pieces[0])
    title = re.sub(r"^\[free\]\s*|\s*[\(\[]free (?:dl|download)[\)\]]", "", title, flags=re.I).strip() or title
    parts = _DASH.split(title, maxsplit=1)
    if len(parts) < 2 or not all(parts):
        return title, artists
    left, right = parts
    names, *feature = re.split(r"\s+(?:feat\.?|ft\.?|featuring)\s+", left, maxsplit=1, flags=re.I)
    listed = [n for n in names.split(", ") if n]
    ours = {artist_key(a) for a in artists}
    if artist_key(names) not in ours and not ours & {artist_key(n) for n in listed}:
        if artist_key(right) in ours:  # "Song - Artist"
            return left, artists
        version = _FEAT.sub("", right)
        if _VERSION.search(version):  # "Dancin - Krono Remix (feat. Luvli)"
            return f"{left} ({version}){right[len(version):]}", artists
        # Someone else uploaded it. Keep them only when the title credits them, as with their own remix.
        artists = [names if len(listed) < 2 else listed[0], *listed[1:],
                   *(a for a in artists if fold(a) and fold(a) in fold(right))]
    elif len(listed) > len(artists):
        artists = listed
    if feature and not _FEAT.search(right) and not _FEAT_TAIL.search(right):
        right = f"{right} (feat. {feature[0]})"
    return right, artists


def tidy_library(con, untangle=True) -> int:
    """Corrects names already in the library. Skips anything the user has corrected by hand.

    Working out title and artist is only right the first time, on YouTube's own title, so later runs just polish.
    """
    changed = 0
    for row in con.execute("SELECT id, title, artist, album, video_id, video_rank FROM songs WHERE video_rank<4").fetchall():
        fixed = CORRECTIONS.get(row["video_id"])
        if fixed:
            title, artists, rank = fixed[0], fixed[1], 4
        else:
            names = ", ".join(n for n in row["artist"].split(", ") if not VIEW_COUNT.match(n))
            artists, rank = split_artists(con, names), row["video_rank"]
            title, artists = (
                (row["title"], artists) if row["album"] else
                tidy(row["title"], artists) if untangle else (polish(row["title"]), artists))
        if (title, ", ".join(artists), rank) != (row["title"], row["artist"], row["video_rank"]):
            con.execute(
                "UPDATE songs SET title=?, artist=?, video_rank=? WHERE id=?", (title, ", ".join(artists), rank, row["id"])
            )
            rename_song(con, row["id"], title, artists[0] if artists else "")
            changed += 1
    # Songs marked "Not for me" in the first version become deleted songs, which can still be put back.
    delete_songs(con, [r["id"] for r in con.execute("SELECT id FROM songs WHERE hidden=1").fetchall()])
    return changed


def fold(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower().replace("&", " and "))
    text = "".join(c for c in text if not unicodedata.combining(c))
    return " ".join(re.sub(r"[^\w]+", " ", re.sub(r"['’`.]", "", text)).split())


def artist_key(artist: str) -> str:
    return re.sub(r"^the ", "", fold(artist)) or "unknown"


def match_key(title: str, main_artist: str) -> str:
    bare = _FEAT_TAIL.sub("", _FEAT.sub("", clean_title(title)))
    return f"{artist_key(main_artist)}|{fold(bare) or title.strip().lower()}"


def merge_songs(con, keep: int, drop: int) -> int:
    """Combines two entries for one song, keeping every play, tag and playlist spot and the better rating."""
    if keep == drop:
        return keep
    old = con.execute("SELECT * FROM songs WHERE id=?", (drop,)).fetchone()
    if old["album"] and old["video_id"]:  # the album version sounds better than a music video, so play that one
        con.execute(
            "UPDATE songs SET video_id=?, title=?, duration=?, thumb=? WHERE id=? AND album='' AND video_rank<=?",
            (old["video_id"], old["title"], old["duration"], old["thumb"], keep, old["video_rank"]),
        )
    for table in ("plays", "videos", "song_tags", "playlist_songs", "song_traits"):
        con.execute(f"UPDATE OR IGNORE {table} SET song_id=? WHERE song_id=?", (keep, drop))
    con.execute(
        "UPDATE songs SET rating=MAX(rating,?), favorite=MAX(favorite,?), yt_liked=MAX(yt_liked,?), hidden=MIN(hidden,?),"
        " genre_user=CASE genre_user WHEN '' THEN ? ELSE genre_user END, note=CASE note WHEN '' THEN ? ELSE note END,"
        " album=CASE album WHEN '' THEN ? ELSE album END, thumb=COALESCE(thumb,?), duration=COALESCE(duration,?),"
        " rated_at=COALESCE(rated_at,?) WHERE id=?",
        (old["rating"], old["favorite"], old["yt_liked"], old["hidden"], old["genre_user"], old["note"], old["album"],
         old["thumb"], old["duration"], old["rated_at"], keep),
    )
    con.execute("DELETE FROM songs WHERE id=?", (drop,))
    recount(con, keep)
    return keep


def rename_song(con, song_id: int, title: str, main_artist: str) -> int:
    """Re-files a song under its corrected title and artist, merging if that song already exists."""
    key = match_key(title, main_artist)
    other = con.execute("SELECT id FROM songs WHERE match_key=? AND id<>?", (key, song_id)).fetchone()
    if other:
        return merge_songs(con, other["id"], song_id)
    con.execute(
        "UPDATE songs SET match_key=?, artist_key=? WHERE id=?", (key, artist_key(main_artist), song_id)
    )
    return song_id


def split_artists(con, joined: str) -> list[str]:
    """Splits "A, B" into names without breaking ones like "Tyler, The Creator"."""
    parts = [p for p in joined.split(", ") if p]
    for count in range(len(parts), 1, -1):
        name = ", ".join(parts[:count])
        if con.execute("SELECT 1 FROM songs WHERE artist_key=?", (artist_key(name),)).fetchone():
            return [name, *parts[count:]]
    if len(parts) > 1 and parts[1].lower().startswith("the "):
        return [", ".join(parts[:2]), *parts[2:]]
    return parts


def delete_songs(con, ids) -> list[int]:
    """Deletes songs but remembers them, with everything needed to put them back."""
    out = []
    for song_id in ids:
        row = con.execute("SELECT * FROM songs WHERE id=?", (song_id,)).fetchone()
        if not row:
            continue
        rows = lambda sql: [list(r) for r in con.execute(sql, (song_id,))]
        data = {
            "song": dict(row),
            "videos": [r[0] for r in rows("SELECT video_id FROM videos WHERE song_id=?")],
            "plays": rows("SELECT played_at, day, source FROM plays WHERE song_id=?"),
            "tags": [r[0] for r in rows("SELECT tag_id FROM song_tags WHERE song_id=?")],
            "playlists": rows("SELECT playlist_id, position FROM playlist_songs WHERE song_id=?"),
        }
        deleted = con.execute(
            "INSERT INTO deleted_songs(match_key, title, artist, data, deleted_at) VALUES(?,?,?,?,?)",
            (row["match_key"], row["title"], row["artist"], json.dumps(data), now_iso()),
        ).lastrowid
        con.executemany("INSERT OR REPLACE INTO deleted_videos VALUES(?,?)", [(v, deleted) for v in data["videos"]])
        con.execute("DELETE FROM songs WHERE id=?", (song_id,))
        out.append(deleted)
    return out


def restore_songs(con, deleted_ids) -> int:
    count = 0
    for deleted in deleted_ids:
        row = con.execute("SELECT data FROM deleted_songs WHERE id=?", (deleted,)).fetchone()
        if not row:
            continue
        data = json.loads(row["data"])
        song = {**data["song"], "hidden": 0}
        if con.execute("SELECT 1 FROM songs WHERE id=?", (song["id"],)).fetchone():
            song["id"] = None
        twin = con.execute("SELECT id FROM songs WHERE match_key=?", (song["match_key"],)).fetchone()
        if twin:
            song["match_key"] += "|restored"
        new = con.execute(
            f"INSERT INTO songs({','.join(song)}) VALUES({','.join('?' * len(song))})", list(song.values())
        ).lastrowid
        con.executemany("INSERT OR IGNORE INTO videos VALUES(?,?)", [(v, new) for v in data["videos"]])
        con.executemany(
            "INSERT OR IGNORE INTO plays(song_id, played_at, day, source) VALUES(?,?,?,?)", [(new, *p) for p in data["plays"]]
        )
        con.executemany(  # scenarios and playlists may have been deleted since
            "INSERT OR IGNORE INTO song_tags SELECT ?, id FROM tags WHERE id=?", [(new, t) for t in data["tags"]]
        )
        con.executemany(
            "INSERT OR IGNORE INTO playlist_songs SELECT id, ?, ? FROM playlists WHERE id=?",
            [(new, position, playlist) for playlist, position in data["playlists"]],
        )
        if twin:
            merge_songs(con, twin["id"], new)
        con.execute("DELETE FROM deleted_songs WHERE id=?", (deleted,))
        count += 1
    return count


def upsert_song(
    con, *, title, artists, video_id=None, album="", duration=None, thumb=None, rank=0, liked=False, upload=False
) -> int | None:
    """Adds a song, or folds new details into the one already there. Never touches ratings or tags.

    upload marks a video rather than a catalogue song, so its title needs tidying. Returns None for a deleted song.

    rank says how good a source the video is: 3 = signed-in YouTube Music, 2 = YouTube Music history, 1 = YouTube.
    """
    artists = [clean_artist(a) for a in artists if a and a.strip() and not VIEW_COUNT.match(a.strip())]
    if video_id in CORRECTIONS:
        title, artists = CORRECTIONS[video_id]
        rank = 4
    else:
        title, artists = tidy(title, artists) if upload else (clean_title(title), artists)
    main = artists[0] if artists else ""
    display = ", ".join(artists)
    row = None
    if video_id:
        row = con.execute(
            "SELECT s.* FROM videos v JOIN songs s ON s.id=v.song_id WHERE v.video_id=?", (video_id,)
        ).fetchone()
    key = match_key(title, main)
    if row is None and con.execute(
        "SELECT 1 FROM deleted_videos WHERE video_id=? UNION ALL SELECT 1 FROM deleted_songs WHERE match_key=?", (video_id, key)
    ).fetchone():
        return None
    if row is None:
        row = con.execute("SELECT * FROM songs WHERE match_key=?", (key,)).fetchone()
    if row is None:
        song_id = con.execute(
            "INSERT INTO songs(match_key, artist_key, video_id, video_rank, title, artist, album, duration, thumb,"
            " yt_liked, created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
            (key, artist_key(main), video_id, rank, title, display, album or "", duration, thumb, int(liked), now_iso()),
        ).lastrowid
    else:
        song_id = row["id"]
        better = rank > row["video_rank"]
        con.execute(
            "UPDATE songs SET video_id=?, video_rank=?, title=?, artist=?, album=?, duration=?, thumb=?, yt_liked=?"
            " WHERE id=?",
            (
                video_id if (better and video_id) else (row["video_id"] or video_id),
                max(rank, row["video_rank"]) if video_id else row["video_rank"],
                title if better else row["title"],
                display if (better and display) else row["artist"],
                album or row["album"],
                duration or row["duration"],
                thumb or row["thumb"],
                int(liked or row["yt_liked"]),
                song_id,
            ),
        )
        if better and key != row["match_key"]:
            song_id = rename_song(con, song_id, title, main)
    if video_id:
        con.execute("INSERT OR IGNORE INTO videos VALUES(?,?)", (video_id, song_id))
    return song_id


def recount(con, song_id=None):
    """Refreshes the play counts stored on songs."""
    where, args = ("WHERE id=?", (song_id,)) if song_id else ("", ())
    con.execute(
        "UPDATE songs SET plays=(SELECT COUNT(*) FROM plays p WHERE p.song_id=songs.id),"
        " first_played=(SELECT MIN(played_at) FROM plays p WHERE p.song_id=songs.id),"
        f" last_played=(SELECT MAX(played_at) FROM plays p WHERE p.song_id=songs.id) {where}",
        args,
    )
