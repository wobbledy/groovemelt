"""Music Discovery: while it's on, finds songs you don't have that suit your taste, and adds them to the library.

A few songs you like are picked at random, YouTube Music's radio is read for each, and what comes up is scored by how
many of those songs lead to it, how high it ranks, and whether Deezer says the artists are related. Nothing you've
deleted comes back, and it holds off once enough finds are waiting to be heard.
"""
import json
import random
import threading
from datetime import datetime, timedelta, timezone

from . import db, deezer, library, similar, ytlive

A_DAY, WAITING, SEEDS = 10, 30, 6  # songs added per day, unheard ones that make it hold off, and songs it starts from
finding = threading.Lock()

SEED_SQL = """SELECT s.id, s.video_id, s.title, s.artist, s.artist_key,
  s.rating * 1.0 + s.favorite * 3 + s.yt_liked + MIN(3, (SELECT COUNT(*) FROM plays p WHERE p.song_id=s.id AND p.day>=?) * 0.5) + MIN(2, s.plays * 0.1) weight
  FROM songs s WHERE s.video_id IS NOT NULL AND s.rating NOT IN (1, 2) AND s.id NOT IN (SELECT song_id FROM discoveries d JOIN songs x ON x.id=d.song_id WHERE x.rating<4 AND x.favorite=0)
  ORDER BY weight DESC LIMIT 300"""
UNHEARD = "SELECT COUNT(*) FROM discoveries d JOIN songs s ON s.id=d.song_id WHERE s.plays=0 AND s.rating=0 AND s.favorite=0"


class NothingFound(RuntimeError):
    """YouTube Music couldn't be reached, or had nothing new."""


def is_on(con):
    return db.get_setting(con, "discovery", "0") == "1"


def pick_seeds(con, dice, count=SEEDS):
    """Songs you like, one per artist, with better liked ones more likely."""
    since = (datetime.now(db.LOCAL_TZ) - timedelta(days=60)).strftime("%Y-%m-%d")
    pool, seeds = [dict(r) for r in con.execute(SEED_SQL, (since,)) if r["weight"] > 0], []
    while pool and len(seeds) < count:
        seed = dice.choices(pool, [s["weight"] for s in pool])[0]
        seeds.append(seed)
        pool = [s for s in pool if s["artist_key"] != seed["artist_key"]]
    return seeds


def choose(con, radios, count):
    """Ranks what the radios suggest. radios is a list of (seed, tracks)."""
    owned = {r[0] for r in con.execute("SELECT video_id FROM videos UNION SELECT video_id FROM deleted_videos")}
    keys = {r[0] for r in con.execute("SELECT match_key FROM songs UNION SELECT match_key FROM deleted_songs")}
    # An artist whose songs you've mostly given one or two stars, or deleted more than once, isn't worth trying again.
    disliked = {r[0] for r in con.execute(
        "SELECT artist_key FROM songs WHERE rating>0 GROUP BY artist_key HAVING AVG(rating)<=2")}
    gone = {}
    for row in con.execute("SELECT artist FROM deleted_songs"):
        name = db.artist_key((deezer.names(row["artist"]) or [""])[0])
        gone[name] = gone.get(name, 0) + 1
    disliked |= {name for name, times in gone.items() if times >= 2}
    links = {r["artist_key"]: set(json.loads(r["related"])) for r in con.execute("SELECT * FROM artist_links")}

    found = {}
    for seed, tracks in radios:
        for rank, track in enumerate(tracks):
            artist = (track["artists"] or [""])[0]
            name, key = db.artist_key(artist), db.match_key(track["title"], artist)
            if (not artist or not track.get("album")  # an upload rather than a real release
                    or track["video_id"] in owned or key in keys or name in disliked or similar.VERSION.search(track["title"])):
                continue
            score = 1 - 0.7 * rank / max(1, len(tracks)) + (0.5 if name in links.get(seed["artist_key"], ()) else 0)
            entry = found.setdefault(key, {"track": track, "artist": name, "score": 0, "best": 0, "because": None})
            entry["score"] += score
            if score > entry["best"]:
                entry["best"], entry["because"] = score, seed["title"]
    picked, artists, sources = [], set(), {}
    for entry in sorted(found.values(), key=lambda e: -e["score"]):
        if len(picked) >= count:
            break
        # One song per artist, and no single song of yours decides everything.
        if entry["artist"] in artists or sources.get(entry["because"], 0) >= max(2, count // 3):
            continue
        artists.add(entry["artist"])
        sources[entry["because"]] = sources.get(entry["because"], 0) + 1
        picked.append(entry)
    return picked


def find(count=A_DAY, dice=None):
    """Finds new songs and adds them. Returns how many were added."""
    with finding:
        with db.reading() as con:
            seeds = pick_seeds(con, random.Random(dice))
        if not seeds:
            raise NothingFound("There's nothing to go on yet. Rate, favorite or play a few songs first.")
        radios = [(seed, tracks) for seed in seeds if (tracks := ytlive.radio(seed["video_id"], 20))]
        if not radios:
            raise NothingFound("Couldn't reach YouTube Music. Try again in a while.")
        with db.writing() as con:
            added = 0
            for entry in choose(con, radios, count):
                track = entry["track"]
                song = db.upsert_song(con, title=track["title"], artists=track["artists"], video_id=track["video_id"],
                                      album=track["album"], duration=track["duration"], thumb=track["thumb"], rank=3)
                if song:
                    added += con.execute("INSERT OR IGNORE INTO discoveries VALUES(?,?,?)", (song, db.now_iso(), entry["because"])).rowcount
            db.set_setting(con, "discovery_last", db.now_iso())
    return added


def state(con):
    """What the Discover page shows: finds you haven't rated or favorited yet, newest first."""
    rows = con.execute(
        f"SELECT {library.SONG_COLUMNS}, d.found_at, d.because FROM discoveries d JOIN songs s ON s.id=d.song_id"
        " WHERE s.rating=0 AND s.favorite=0 ORDER BY d.found_at DESC, d.rowid LIMIT 100").fetchall()
    kept = con.execute("SELECT COUNT(*) FROM discoveries d JOIN songs s ON s.id=d.song_id WHERE s.rating>=3 OR s.favorite=1").fetchone()[0]
    return {"on": is_on(con), "songs": [library.to_dict(r) for r in rows], "kept": kept, "looking": finding.locked(),
            "a_day": A_DAY, "holding": con.execute(UNHEARD).fetchone()[0] >= WAITING}


class Finder(threading.Thread):
    """Looks once a day while Music Discovery is on."""

    def __init__(self):
        super().__init__(daemon=True, name="finder")
        self.stop = threading.Event()

    def due(self):
        with db.reading() as con:
            if not is_on(con) or con.execute(UNHEARD).fetchone()[0] >= WAITING:
                return False
            last = db.get_setting(con, "discovery_last")
        if not last:
            return True
        then = datetime.strptime(last, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
        return datetime.now(timezone.utc) - then >= timedelta(hours=24)

    def run(self):
        while not self.stop.wait(30):
            try:
                if self.due():
                    find()
            except NothingFound:
                self.stop.wait(3600)
            except Exception as error:  # keep going whatever happens
                print(f"Discovery: {error!r}", flush=True)
                self.stop.wait(3600)
