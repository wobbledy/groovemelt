"""Deezer's public catalogue: genres, related artists and 30-second previews. No account or key needed."""
import re
import threading
import time

import httpx

from . import db

API = "https://api.deezer.com"
_pace, _last = threading.Lock(), [0.0]

FRIENDLY = {
    "Rap/Hip Hop": "Hip hop", "Electro": "Electronic", "Dance": "Electronic", "Techno/House": "Electronic",
    "Dubstep": "Electronic", "Trance": "Electronic", "Chill Out/Trip-Hop/Lounge": "Chill", "Soul & Funk": "Soul and funk",
    "Films/Games": "Soundtrack", "Dancehall/Ragga": "Reggae", "Dub": "Reggae", "Latin Music": "Latin", "Reggaeton": "Latin",
    "Indie Pop": "Pop", "International Pop": "Pop", "Indie Rock": "Rock", "Hard Rock": "Rock", "Singer & Songwriter": "Folk",
}
# When an album lists several genres, these say more about it than a broad one like "Pop".
TELLING = ("Latin", "Reggae", "Country", "Metal", "Jazz", "Blues", "Folk")


def client() -> httpx.Client:
    return httpx.Client(
        timeout=15, follow_redirects=True, headers={"User-Agent": "Groovemelt/1.1 (personal music library)"}
    )


def get(http, path, **params):
    for _ in range(4):
        with _pace:  # stays under Deezer's 50 requests in 5 seconds
            time.sleep(max(0.0, _last[0] + 0.12 - time.monotonic()))
            _last[0] = time.monotonic()
        response = http.get(f"{API}{path}", params=params)
        response.raise_for_status()
        data = response.json()
        if (data.get("error") or {}).get("code") == 4:  # too many requests, which Deezer reports with a 200
            time.sleep(5)
            continue
        return data
    return {}


def names(artist: str) -> list[str]:
    """Everyone credited: "Skrillex & Damian Marley" gives the pair and each of them."""
    out = []
    for part in artist.split(", "):
        out += [part, *re.split(r"\s+(?:&|x|and|vs\.?)\s+", part, flags=re.I)]
    return list(dict.fromkeys(p for p in out if p.strip()))


def bare(title: str) -> str:
    return db.fold(re.sub(r"\s*[\(\[][^\)\]]*[\)\]]", "", title)) or db.fold(title)


def find(http, title: str, artist: str) -> dict | None:
    """The catalogue entry for a song, or None when nothing clearly matches."""
    wanted, credited = bare(title), {db.artist_key(n) for n in names(artist)}
    # Plain words work much better than Deezer's artist:"..." track:"..." search, which misses many songs.
    words = re.sub(r"\s*[\(\[][^\)\]]*[\)\]]", "", title).strip() or title
    for who in list(dict.fromkeys([names(artist)[0] if artist else "", *names(artist)]))[:3]:
        hits = get(http, "/search", q=f"{who} {words}".strip(), limit=8).get("data") or []
        good = [h for h in hits if db.artist_key(h["artist"]["name"]) in credited]
        for test in (lambda t: t == wanted, lambda t: len(wanted) > 4 and (t.startswith(wanted) or wanted.startswith(t) and len(t) > 4)):
            for hit in good:
                if test(bare(hit.get("title") or "")):
                    return hit
    return None


def album_genres(http, album_id) -> list[str]:
    found = (get(http, f"/album/{album_id}").get("genres") or {}).get("data") or []
    return list(dict.fromkeys(FRIENDLY.get(g["name"], g["name"]) for g in found))


def main_genre(genres: list[str]) -> str:
    return next((g for g in TELLING if g in genres), genres[0] if genres else "")


def related(http, artist_id) -> list[str]:
    return [db.artist_key(a["name"]) for a in get(http, f"/artist/{artist_id}/related", limit=40).get("data") or []]
