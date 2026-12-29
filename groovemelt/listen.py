"""Gets to know each song: listens to a 30-second preview, reads what the lyrics are about, and looks up its scene.

Only the measurements are kept. Clips and lyrics are thrown away as soon as they've been measured.
"""
import json
import re
import threading
import time
from collections import Counter
from pathlib import Path

import httpx

from . import db, deezer

try:
    import miniaudio
    import numpy as np
except ImportError:  # everything else still works, just without the sound comparison
    miniaudio = np = None

RATE, SIZE, HOP, BANDS = 22050, 2048, 512, 26
LYRICS = "https://lrclib.net/api/search"
THEMES = {name: frozenset(words.split()) for name, words in json.loads(
    (Path(__file__).parent / "themes.json").read_text(encoding="utf-8")).items()}


# ---------- sound ----------

def measure(samples) -> dict:
    """Turns audio into 13 numbers about its character, plus a tempo."""
    frames = np.lib.stride_tricks.sliding_window_view(samples, SIZE)[::HOP]
    power = np.abs(np.fft.rfft(frames * np.hanning(SIZE + 1)[:-1], axis=1)) ** 2
    power[:, 0] = 0
    hertz = np.arange(power.shape[1]) * RATE / SIZE
    to_mel, from_mel = lambda f: 2595 * np.log10(1 + f / 700), lambda m: 700 * (10 ** (m / 2595) - 1)
    edges = from_mel(np.linspace(to_mel(40), to_mel(10500), BANDS + 2))
    low, mid, high = edges[:-2, None], edges[1:-1, None], edges[2:, None]
    filters = np.clip(np.minimum((hertz - low) / (mid - low), (high - hertz) / (high - mid)), 0, None)
    loud = np.log10(power @ filters.T + 1e-6)  # loudness in 26 pitch bands, moment by moment

    # Tone color: the overall shape of those bands, and how much it changes.
    shape = np.cos(np.pi * np.arange(1, 5)[:, None] * (np.arange(BANDS) + 0.5) / BANDS) * np.sqrt(2 / BANDS)
    color = loud @ shape.T
    size = np.sqrt(power)
    bright = np.log2((size @ hertz) / (size.sum(1) + 1e-9) + 1)
    total = power.sum(1)
    bass = (power[:, hertz < 150].sum(1) / (total + 1e-9)).mean()

    # Rhythm: sudden rises in loudness are beats and hits. Tempo is the spacing at which they repeat.
    hits = np.concatenate([[0], np.clip(np.diff(loud, axis=0), 0, None).sum(1)])
    beat, count = hits - hits.mean(), len(hits)
    spectrum = np.fft.rfft(beat, 2 * count)
    repeat = np.fft.irfft(np.abs(spectrum) ** 2)[:count] / np.arange(count, 0, -1)
    bpm = np.arange(60, 200.5, 0.5)
    spacing = 60 * RATE / HOP / bpm
    at = lambda lag: np.interp(lag, np.arange(count), repeat)
    likely = np.exp(-0.5 * (np.log2(bpm / 115) / 0.9) ** 2)
    tempo = float(bpm[np.argmax((at(spacing) + 0.5 * at(2 * spacing)) * likely)])
    numbers = [
        *color.mean(0), *color.std(0)[:3], bright.mean(), bright.std(), bass, hits.mean(),
        hits.std() / (hits.mean() + 1e-9), np.log10(total + 1e-6).std(),
    ]
    return {"tempo": tempo, "sound": [round(float(n), 4) for n in numbers]}


def hear(clip: bytes) -> dict | None:
    if miniaudio is None:
        return None
    decoded = miniaudio.decode(clip, output_format=miniaudio.SampleFormat.FLOAT32, nchannels=1, sample_rate=RATE)
    samples = np.asarray(decoded.samples, dtype=np.float32)
    if len(samples) < RATE * 5 or np.abs(samples).max() < 1e-4:
        return None
    return measure(samples)


# ---------- subject ----------

def subjects(lyrics: str) -> dict:
    """What a song is about, as a strength from 0 to 1 for each theme its words touch on."""
    words = [w.strip("'") for w in re.findall(r"[a-z']+", lyrics.lower().replace("\u2019", "'"))]
    if len(words) < 30:
        return {}
    counts, out = Counter(words), {}
    for theme, vocabulary in THEMES.items():
        # The square root stops one repeated chorus word from deciding the subject on its own.
        found = [counts[w] ** 0.5 for w in vocabulary if w in counts]
        strength = sum(found) / len(words) ** 0.5
        if len(found) >= 2 and strength >= 0.12:
            out[theme] = round(min(1.0, strength), 3)
    return out


def read_subjects(http, title, artist) -> dict | None:
    """Themes for a song, or None when LRCLIB has no lyrics for it."""
    name = re.sub(r"\s*[\(\[][^\)\]]*[\)\]]", "", title).strip() or title
    for who in deezer.names(artist)[:2]:
        for attempt in range(3):  # LRCLIB has brief hiccups
            response = http.get(LYRICS, params={"track_name": name, "artist_name": who})
            found = response.json() if response.status_code == 200 else None
            if isinstance(found, list):
                break
            time.sleep(1 + attempt)
        else:
            continue
        matches = [m for m in found if deezer.bare(m.get("trackName") or "") == deezer.bare(title)]
        words = next((m["plainLyrics"] for m in matches if m.get("plainLyrics")), None)
        if words:
            return subjects(words)
        if any(m.get("instrumental") for m in matches):
            return {"instrumental": 1.0}
    return None


# ---------- one song ----------

def study(http, song_id) -> bool:
    """Learns about one song and saves it. Raises httpx.HTTPError if the internet is the problem."""
    with db.reading() as con:
        song = con.execute("SELECT * FROM songs WHERE id=?", (song_id,)).fetchone()
        if not song:
            return False
        linked = con.execute("SELECT 1 FROM artist_links WHERE artist_key=?", (song["artist_key"],)).fetchone()
    hit = deezer.find(http, song["title"], song["artist"])
    genres, heard, links = [], None, None
    if hit:
        genres = deezer.album_genres(http, hit["album"]["id"])
        if not linked:
            links = deezer.related(http, hit["artist"]["id"])
        if hit.get("preview") and miniaudio:
            clip = http.get(hit["preview"])
            if clip.status_code == 200:
                try:
                    heard = hear(clip.content)
                except miniaudio.MiniaudioError:
                    heard = None
    try:
        about = read_subjects(http, song["title"], song["artist"])
    except (httpx.HTTPError, ValueError):
        about = None  # lyrics are a bonus, so a hiccup there doesn't hold up the rest
    with db.writing() as con:
        if not con.execute("SELECT 1 FROM songs WHERE id=?", (song_id,)).fetchone():
            return False
        con.execute(
            "INSERT INTO song_traits(song_id, genres, tempo, sound, subjects, studied_at) VALUES(?,?,?,?,?,?)"
            " ON CONFLICT(song_id) DO UPDATE SET genres=CASE excluded.genres WHEN '[]' THEN genres ELSE excluded.genres END,"
            " tempo=COALESCE(excluded.tempo, tempo), sound=COALESCE(excluded.sound, sound),"
            " subjects=COALESCE(excluded.subjects, subjects), studied_at=excluded.studied_at",
            (song_id, json.dumps(genres), heard and heard["tempo"], heard and json.dumps(heard["sound"]),
             None if about is None else json.dumps(about), db.now_iso()),
        )
        if links is not None:
            con.execute("INSERT OR REPLACE INTO artist_links VALUES(?,?)", (song["artist_key"], json.dumps(links)))
        if genres:
            con.execute("UPDATE songs SET genre_auto=? WHERE id=? AND genre_auto=''", (deezer.main_genre(genres), song_id))
    return True


def recheck():
    """Songs studied before the audio packages were installed get another go once they are."""
    with db.writing() as con:
        if miniaudio and db.get_setting(con, "heard_before") != "1":
            con.execute("UPDATE song_traits SET studied_at='' WHERE sound IS NULL")
        db.set_setting(con, "heard_before", "1" if miniaudio else "0")


class Listener(threading.Thread):
    """Works through the library in the background, most played first, about one song every couple of seconds."""

    def __init__(self):
        super().__init__(daemon=True, name="listener")
        self.stop, self.problem = threading.Event(), None

    def run(self):
        recheck()
        http = deezer.client()
        while not self.stop.wait(0.2):
            try:
                with db.reading() as con:
                    paused = db.get_setting(con, "listening", "1") != "1"
                    row = None if paused else con.execute(
                        "SELECT id FROM songs WHERE id NOT IN (SELECT song_id FROM song_traits WHERE studied_at<>'') ORDER BY plays DESC, id LIMIT 1"
                    ).fetchone()
                if not row:
                    self.problem = None
                    self.stop.wait(20)
                    continue
                study(http, row["id"])
                self.problem = None
            except httpx.HTTPError:
                self.problem = "Waiting for the internet connection."
                self.stop.wait(60)
            except Exception as error:  # one odd song shouldn't stop the rest
                print(f"Listening to song {row['id']}: {error!r}", flush=True)
                with db.writing() as con:
                    con.execute("INSERT INTO song_traits(song_id, genres, studied_at) SELECT id, '[]', ? FROM songs WHERE id=?"
                                " ON CONFLICT(song_id) DO UPDATE SET studied_at=excluded.studied_at",
                                (db.now_iso(), row["id"]))


def progress(con) -> dict:
    one = lambda sql: con.execute(sql).fetchone()[0]
    return {
        "songs": one("SELECT COUNT(*) FROM songs"), "studied": one("SELECT COUNT(*) FROM song_traits WHERE studied_at<>''"),
        "heard": one("SELECT COUNT(*) FROM song_traits WHERE sound IS NOT NULL"),
        "read": one("SELECT COUNT(*) FROM song_traits WHERE subjects IS NOT NULL"),
        "on": db.get_setting(con, "listening", "1") == "1", "can_hear": miniaudio is not None,
    }
