"""Builds demo/data.json from a Groovemelt library: python demo/make_data.py path/to/data-folder id id id...

Only titles, artists, video ids, genres and sound measurements are taken. Plays, ratings and playlists are made up.
"""
import json
import os
import random
import sqlite3
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

source = sqlite3.connect(Path(sys.argv[1]) / "groovemelt.db")
source.row_factory = sqlite3.Row
os.environ["GROOVEMELT_DATA"] = tempfile.mkdtemp()
sys.path.insert(0, str(Path(__file__).parents[1]))
from groovemelt import db, library, similar  # noqa: E402

dice = random.Random(12)
db.init()
now = datetime.now(timezone.utc)
plays, extra = [], {}
picked = [int(i) for i in sys.argv[2:]]
FIX = {"Bob Marley": "Reggae", "RÜFÜS DU SOL": "Electronic", "The Jimi Hendrix Experience": "Rock", "Slightly Stoopid": "Reggae", "Glass Animals": "Alternative", "MGMT": "Alternative"}
with db.writing() as con:
    for name in ("Late night", "Road trip"):
        con.execute("INSERT INTO playlists(name, kind, created_at) VALUES(?, 'manual', ?)", (name, db.now_iso()))
    for n, old in enumerate(picked):
        s = source.execute("SELECT * FROM songs WHERE id=?", (old,)).fetchone()
        genre = FIX.get(s["artist"], s["genre_auto"])
        rating = dice.choice([0, 0, 3, 4, 4, 5, 5])
        new = con.execute(
            "INSERT INTO songs(match_key, artist_key, video_id, title, artist, genre_auto, duration, rating, favorite, created_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
            (s["match_key"], s["artist_key"], s["video_id"], s["title"], s["artist"], genre, s["duration"], rating, rating == 5 and dice.random() < 0.7, db.now_iso())).lastrowid
        traits = source.execute("SELECT * FROM song_traits WHERE song_id=?", (old,)).fetchone()
        if traits:
            con.execute("INSERT INTO song_traits VALUES(?,?,?,?,?,?)", (new, json.dumps([genre]), traits["tempo"], traits["sound"], traits["subjects"], "x"))
        link = source.execute("SELECT * FROM artist_links WHERE artist_key=?", (s["artist_key"],)).fetchone()
        if link:
            con.execute("INSERT OR IGNORE INTO artist_links VALUES(?,?)", (link["artist_key"], link["related"]))
        for _ in range(dice.randint(4, 46)):
            ago = int(dice.triangular(0, 420, 30))
            plays.append([ago, new])
            con.execute("INSERT OR IGNORE INTO plays(song_id, played_at, day, source) VALUES(?,?,?,'takeout')",
                        (new, db.to_iso(now - timedelta(days=ago, minutes=dice.randint(0, 900))), db.local_day(now - timedelta(days=ago))))
        for tag in dice.sample([1, 2, 3], dice.choice([0, 1, 1, 2])):
            con.execute("INSERT INTO song_tags VALUES(?,?)", (new, tag))
    lists = [r["id"] for r in con.execute("SELECT id FROM playlists WHERE kind='manual'")]
    for p in lists:
        for position, song in enumerate(dice.sample(range(1, len(picked) + 1), 12)):
            con.execute("INSERT INTO playlist_songs VALUES(?,?,?)", (p, song, position))
    db.recount(con)
with db.reading() as con:
    songs = library.search(con, {}, "added", 200)[1]
    mixes = {s["id"]: [{k: item[k] for k in ("id", "score", "parts", "why")} for item in similar.build(con, s["id"], 24, (), False, 3)] for s in songs}
    data = {
        "songs": [{k: s[k] for k in ("id", "video_id", "title", "artist", "genre", "duration", "rating", "favorite", "tags")} for s in sorted(songs, key=lambda s: s["id"])],
        "plays": sorted(plays), "mixes": mixes, "feel": {s["id"]: library.feel(con, s["id"]) for s in songs},
        "tags": [dict(r) for r in con.execute("SELECT id, name FROM tags")],
        "playlists": [{**dict(r), "rules": json.loads(r["rules"]), "songs": [x["song_id"] for x in con.execute("SELECT song_id FROM playlist_songs WHERE playlist_id=? ORDER BY position", (r["id"],))]}
                      for r in con.execute("SELECT id, name, kind, rules FROM playlists")],
        "weights": {**similar.WEIGHTS, "together": similar.TOGETHER, "radio": similar.RADIO},
    }
(Path(__file__).parent / "data.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(songs), "songs,", len(plays), "plays,")
