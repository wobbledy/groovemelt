"""Fills in genres from Deezer's public catalogue. YouTube doesn't publish genres.

Looks up each artist once, using their most played songs, and gives the winning genre to all of that artist's songs.
Genres the user sets are stored separately and always win.
"""
from collections import Counter

import httpx

from . import db, deezer


def fill(progress=lambda text: None, http=None, retry_empty=False) -> dict:
    own = http is None
    http = http or deezer.client()
    done, failures = 0, 0
    try:
        with db.writing() as con:
            if not db.get_setting(con, "better_search"):  # artists the older search missed deserve another look
                con.execute("DELETE FROM settings WHERE key LIKE 'genre:%'")
                db.set_setting(con, "better_search", "1")
            con.execute(  # new songs by an artist we already know need no lookup
                "UPDATE songs SET genre_auto=COALESCE((SELECT o.genre_auto FROM songs o WHERE o.artist_key=songs.artist_key"
                " AND o.genre_auto<>'' LIMIT 1), '') WHERE genre_auto=''"
            )
        with db.reading() as con:
            tried = "" if retry_empty else " AND artist_key NOT IN (SELECT substr(key, 7) FROM settings WHERE key LIKE 'genre:%')"
            artists = con.execute(
                "SELECT artist_key, SUM(plays) p FROM songs WHERE genre_auto='' AND artist_key<>'unknown'"
                f"{tried} GROUP BY artist_key ORDER BY p DESC, COUNT(*) DESC"
            ).fetchall()
        for number, row in enumerate(artists, 1):
            if number % 10 == 1:
                progress(f"Looking up genres: artist {number:,} of {len(artists):,}")
            with db.reading() as con:
                songs = con.execute(
                    "SELECT title, artist FROM songs WHERE artist_key=? ORDER BY plays DESC LIMIT 3", (row["artist_key"],)
                ).fetchall()
            votes = Counter()
            try:
                for song in songs:
                    hit = deezer.find(http, song["title"], song["artist"])
                    genre = hit and deezer.main_genre(deezer.album_genres(http, hit["album"]["id"]))
                    if genre:
                        votes[genre] += 1
            except (httpx.HTTPError, ValueError, KeyError):
                failures += 1
                if failures >= 5 and not done:
                    raise RuntimeError("Couldn't reach Deezer to look up genres. Check the server's internet access.")
                continue
            with db.writing() as con:
                if votes:
                    con.execute(
                        "UPDATE songs SET genre_auto=? WHERE artist_key=? AND genre_auto=''",
                        (votes.most_common(1)[0][0], row["artist_key"]),
                    )
                    done += 1
                else:
                    db.set_setting(con, f"genre:{row['artist_key']}", "none")
    finally:
        if own:
            http.close()
    return {"artists_found": done, "artists_checked": len(artists)}
