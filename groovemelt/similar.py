"""The mix algorithm: given one song, choose what should play after it.

    match(a, b)  =  a weighted sum of four signals, each from 0 to 1. One we know nothing about counts as a poor match,
                    so a song never wins on a single lucky signal.
                      artists   same artist, artists Deezer calls related, or how much their circles of artists overlap
                      genre     genres in common; sharing "Pop" says less than sharing "Reggae"
                      sound     tempo, tone, bass, brightness and punch, measured from a preview clip
                      subject   what the lyrics are about (being instrumental isn't a subject)
                    +  a bonus for how often you've played the two in one sitting
                    +  a bonus for what YouTube Music's own radio for the seed plays: the song itself, or its artist

    A song also needs a real reason to be there (see belongs), so lyrics alone never let one in. Then your taste nudges
    it (ratings, favorites, shared scenarios, not just played), and the queue is built one song at a time: 75% match to
    the song you started with, 25% match to the song before, so it flows.
"""
import json
import math
import random
import re
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone

from . import db, deezer

WEIGHTS = {"artists": 0.55, "genre": 0.18, "sound": 0.22, "subject": 0.05}
UNKNOWN = 0.2  # what a signal is worth when there's nothing to go on
TOGETHER, RADIO = 0.15, 0.25
RATING = {0: 1.0, 1: 0.0, 2: 0.75, 3: 1.0, 4: 1.08, 5: 1.15}  # one star means never
SEED_PULL, FLOW = 0.75, 0.25
PER_ARTIST, ARTIST_GAP = 3, 4
FLOOR = 0.27  # songs scoring under this, or far under the best score, are not similar enough to play
SITTING = timedelta(minutes=25)

ODD_ONES = {"Soundtrack", "Comedy", "Film Scores", "TV Soundtracks", "Kids", "Christian", "Gospel"}  # only follow their own kind
VERSION = re.compile(r"\b(remix|flip|bootleg|mashup|bass boosted|slowed|sped up|nightcore|8d|live|cover|karaoke|parody|instrumental)\b", re.I)

# Typical value and spread of each sound measurement, from 52 real songs across six styles, and how much each matters.
SOUND_MEAN = (2.771, 0.284, 0.643, 0.186, 1.438, 1.028, 0.806, 11.092, 0.514, 0.482, 3.263, 1.423, 0.413)
SOUND_SPREAD = (1.034, 0.668, 0.448, 0.298, 0.444, 0.246, 0.215, 0.332, 0.162, 0.149, 0.909, 0.263, 0.157)
SOUND_WEIGHT = (1, 0.6, 0.6, 0.4, 1, 1, 1, 0.6, 1.2, 0.7, 1.8, 1.4, 1)


class Library:
    """Everything the algorithm knows, read from the database once per mix."""

    def __init__(self, con):
        self.songs = {}
        for row in con.execute(
            "SELECT s.*, t.genres, t.tempo, t.sound, t.subjects,"
            " (SELECT group_concat(tag_id) FROM song_tags g WHERE g.song_id=s.id) tags"
            " FROM songs s LEFT JOIN song_traits t ON t.song_id=s.id"
        ):
            song = dict(row)
            listed = json.loads(song["genres"]) if song["genres"] else []
            song["genres"] = {song["genre_user"]} if song["genre_user"] else set(listed or filter(None, [song["genre_auto"]]))
            raw = json.loads(song["sound"]) if song["sound"] else None
            song["sound"] = raw and [
                max(-3, min(3, (v - m) / s)) for v, m, s in zip(raw, SOUND_MEAN, SOUND_SPREAD)
            ]
            song["subjects"] = json.loads(song["subjects"]) if song["subjects"] else None
            song["tags"] = set((song["tags"] or "").split(",")) - {""}
            song["credits"] = {db.artist_key(n) for n in deezer.names(song["artist"])} | {song["artist_key"]}
            song["bare"] = deezer.bare(song["title"])
            self.songs[song["id"]] = song
        self.links = {r["artist_key"]: json.loads(r["related"]) for r in con.execute("SELECT * FROM artist_links")}
        self._borrow()
        self._circles()
        self.rarity = self._rarity(s["genres"] for s in self.songs.values())
        self.theme_rarity = self._rarity(s["subjects"] or () for s in self.songs.values())
        self._sittings(con)

    def _borrow(self):
        """Fills gaps from the same artist under another name: "Bob Marley" learns from "Bob Marley & The Wailers"."""
        genres, words = defaultdict(Counter), {}
        for song in self.songs.values():
            for name in song["credits"]:
                genres[name].update(song["genres"])
        for name in set(genres) | set(self.links):
            words[name] = frozenset(name.split()) - {"the", "and"}
        known = [n for n in words if genres[n] or self.links.get(n)]
        def others(name):  # "damian jr gong marley" is "damian marley": every word of the shorter name is in the longer
            mine = words.get(name, frozenset())
            alike = [n for n in known if n != name and min(len(mine), len(words[n])) >= 2 and (mine <= words[n] or words[n] <= mine)]
            return sorted(alike, key=lambda n: (" and " in n, len(mine ^ words[n])))  # a duo with someone else comes last
        for key in {s["artist_key"] for s in self.songs.values()}:
            songs = [s for s in self.songs.values() if s["artist_key"] == key]
            bare = [s for s in songs if not s["genres"]]
            if not bare and self.links.get(key):
                continue
            same = [n for n in dict.fromkeys([key, *others(key), *(c for s in songs for c in s["credits"])])]
            if not self.links.get(key):
                found = next((self.links[n] for n in same if self.links.get(n)), None)
                if found:
                    self.links[key] = found
            votes = sum((genres[n] for n in same), Counter())
            if not votes:  # nothing under any name, so ask the artists it's related to
                votes = sum((genres[n] for n in (self.links.get(key) or ())[:12]), Counter())
            if votes:
                for song in bare:
                    song["genres"] = {votes.most_common(1)[0][0]}

    def _circles(self):
        """Describes each artist by the artists around them, two steps out, so scenes can be compared by degree."""
        near = {}
        for key, related in self.links.items():
            if related:
                near[key] = {key: 1.0, **{n: 0.9 - 0.015 * i for i, n in enumerate(related)}}
        wide = {}
        for key, around in near.items():
            spread = Counter(around)
            for name, strength in around.items():
                for other, more in (near.get(name) or {}).items() if name != key else ():
                    spread[other] += 0.25 * strength * more
            wide[key] = spread
        common = Counter(n for spread in wide.values() for n in spread)
        self.circles = {}
        for key, spread in wide.items():
            lifted = {n: v * math.log(1 + len(wide) / common[n]) for n, v in spread.items()}
            size = math.sqrt(sum(v * v for v in lifted.values())) or 1
            self.circles[key] = {n: v / size for n, v in lifted.items()}

    @staticmethod
    def _rarity(groups):
        groups = [g for g in groups if g]
        counts = Counter(name for group in groups for name in group)
        return {name: 0.3 + math.log((1 + len(groups)) / count) for name, count in counts.items()}

    def _sittings(self, con):
        """Splits your history into sittings, and counts which songs turn up in the same ones."""
        self.sittings, self.pairs = Counter(), defaultdict(Counter)
        current, last = set(), None
        def close():
            for a in current:
                self.sittings[a] += 1
                for b in current:
                    if a != b:
                        self.pairs[a][b] += 1
        # Live sync only knows the day, not the time, so it can't say what was played together.
        for row in con.execute("SELECT song_id, played_at FROM plays WHERE source<>'live' ORDER BY played_at"):
            at = datetime.fromisoformat(row["played_at"].replace("Z", "+00:00"))
            if last and at - last > SITTING or len(current) > 60:
                close()
                current = set()
            current.add(row["song_id"])
            last = at
        close()

    # ---------- the signals: 0 to 1, or None when there's nothing to go on ----------

    def artists(self, a, b):
        if a["artist_key"] == b["artist_key"]:
            return 1.0
        if a["credits"] & b["credits"]:
            return 0.92
        ours, theirs = self.links.get(a["artist_key"]), self.links.get(b["artist_key"])
        if not ours and not theirs:
            return None
        best = 0.0
        for links, other in ((ours, b), (theirs, a)):
            for rank, name in enumerate(links or ()):
                if name in other["credits"]:
                    best = max(best, 0.95 - 0.012 * rank)
                    break
        x, y = self.circles.get(a["artist_key"]), self.circles.get(b["artist_key"])
        if x and y:  # not directly related, but how much do their scenes overlap?
            if len(y) < len(x):
                x, y = y, x
            best = max(best, 0.9 * math.sqrt(sum(v * y.get(n, 0) for n, v in x.items())))
        elif not best:
            return None
        return best

    def genre(self, a, b):
        if not a["genres"] or not b["genres"]:
            return None
        weigh = lambda names: sum(self.rarity.get(n, 1) for n in names)
        shared = a["genres"] & b["genres"]
        telling = max((min(1.0, 0.55 + 0.2 * self.rarity.get(n, 1)) for n in shared), default=0)
        return telling * math.sqrt(weigh(shared) / weigh(a["genres"] | b["genres"]))

    @staticmethod
    def sound(a, b):
        if not a["sound"] or not b["sound"]:
            return None
        gap = math.sqrt(
            sum(w * (x - y) ** 2 for w, x, y in zip(SOUND_WEIGHT, a["sound"], b["sound"])) / sum(SOUND_WEIGHT)
        )
        beat = abs(math.log2(a["tempo"] / b["tempo"]))
        gap += min(beat, abs(beat - 1) + 0.08)  # half time and double time feel close
        return 1 / (1 + math.exp((gap - 1.4) * 3.2))

    def subject(self, a, b):
        lift = lambda song: {t: v * self.theme_rarity.get(t, 1) for t, v in (song["subjects"] or {}).items() if t != "instrumental"}
        x, y = lift(a), lift(b)
        if not x or not y:
            return None
        size = math.sqrt(sum(v * v for v in x.values()) * sum(v * v for v in y.values()))
        return sum(v * y.get(t, 0) for t, v in x.items()) / size

    def together(self, a, b):
        both = self.pairs[a["id"]][b["id"]] if a["id"] in self.pairs else 0
        # Once could be chance, so it only counts for half. It takes a habit to count fully.
        return min(1.0, 2 * both / math.sqrt(self.sittings[a["id"]] * self.sittings[b["id"]])) * both / (both + 1) if both else 0.0

    # ---------- putting them together ----------

    def match(self, a, b):
        parts = {name: getattr(self, name)(a, b) for name in WEIGHTS}
        score = sum(weight * (UNKNOWN if parts[name] is None else parts[name]) for name, weight in WEIGHTS.items())
        if (a["genres"] ^ b["genres"]) & ODD_ONES and not a["genres"] & b["genres"] & ODD_ONES and a["artist_key"] != b["artist_key"]:
            score *= 0.6
        if parts["sound"] is not None and parts["sound"] < 0.2:
            score *= 0.85  # a jarring change of feel, whoever made it
        if VERSION.search(b["title"]) and not VERSION.search(a["title"]):
            score *= 0.93
        parts["together"] = self.together(a, b)
        return score + TOGETHER * parts["together"], parts

    @staticmethod
    def belongs(parts):
        """Whether anything solid ties a song to the seed."""
        near, genre, sound = parts["artists"] or 0, parts["genre"] or 0, parts["sound"] or 0
        if parts["artists"] is None and parts["sound"] is None:  # not studied yet, so the genre has to do
            return genre >= 0.5 or parts["together"] >= 0.3 or parts.get("radio", 0) > 0
        return near >= 0.4 or parts["together"] >= 0.3 or parts.get("radio", 0) > 0 or (genre >= 0.5 and (near >= 0.2 or sound >= 0.5))

    @staticmethod
    def taste(seed, song, now):
        liking = RATING[song["rating"]] + (0.05 if song["favorite"] else 0) + (0.06 if seed["tags"] & song["tags"] else 0)
        if song["last_played"]:
            ago = now - datetime.fromisoformat(song["last_played"].replace("Z", "+00:00"))
            liking *= 0.6 if ago < timedelta(hours=3) else 0.85 if ago < timedelta(hours=24) else 1
        return liking


def build(con, seed_id, size=40, radio=(), new_songs=True, dice=None):
    """Returns the songs to play after the seed, each with its score and the reasons for it.

    radio is YouTube Music's own suggestions, best first. It supplies the songs you don't have yet.
    """
    library, dice, now = Library(con), random.Random(dice), datetime.now(timezone.utc)
    seed = library.songs[seed_id]
    owned = {r["video_id"]: r["song_id"] for r in con.execute("SELECT video_id, song_id FROM videos")}
    blocked = {r[0] for r in con.execute("SELECT video_id FROM deleted_videos")}
    blocked_keys = {r[0] for r in con.execute("SELECT match_key FROM deleted_songs")}
    keys = {s["match_key"]: s["id"] for s in library.songs.values()}

    on_radio, unheard, radio_artists = {}, [], {}
    for rank, track in enumerate(radio):
        key = db.match_key(track["title"], (track["artists"] or [""])[0])
        song_id = owned.get(track["video_id"]) or keys.get(key)
        for name in track["artists"] or ():
            radio_artists.setdefault(db.artist_key(name), 1 - rank / max(1, len(radio)))
        if song_id:
            on_radio.setdefault(song_id, 1 - rank / max(1, len(radio)))
        elif track["video_id"] not in blocked and key not in blocked_keys:
            unheard.append(track)

    # 1. Score every song you own against the seed.
    ranked = []
    for song in library.songs.values():
        if song["id"] == seed_id or not song["video_id"] or song["bare"] == seed["bare"] or song["rating"] == 1:
            continue
        score, parts = library.match(seed, song)
        # Its radio rarely has the exact songs you own, but the artists it picks say a lot too.
        parts["radio"] = max(on_radio.get(song["id"], 0.0), 0.6 * max((radio_artists.get(n, 0) for n in song["credits"] - seed["credits"]), default=0))
        if not library.belongs(parts):
            continue
        score = (score + RADIO * parts["radio"]) * library.taste(seed, song, now)
        ranked.append((score, song, parts))
    ranked.sort(key=lambda r: -r[0])
    floor = max(FLOOR, ranked[0][0] * 0.38) if ranked else 0
    pool = [r for r in ranked[:max(150, size * 4)] if r[0] >= floor]

    # 2. Build the queue one song at a time.
    queue, previous, used, titles, recent = [], seed, Counter(), {seed["bare"]}, [seed["artist_key"]]
    strangers = set()
    while len(queue) < size:
        fits = [r for r in pool if r[1]["bare"] not in titles and used[r[1]["artist_key"]] < PER_ARTIST]
        spaced = [r for r in fits if r[1]["artist_key"] not in recent[-ARTIST_GAP:]]
        if new_songs and unheard and (len(queue) % 4 == 2 or not spaced):
            # Every fourth song is one you don't have, and more once your own similar songs run out.
            track = next((t for t in unheard if db.artist_key((t["artists"] or [""])[0]) not in strangers
                          and deezer.bare(t["title"]) not in titles), None)
            if track:
                unheard.remove(track)
                strangers.add(db.artist_key((track["artists"] or [""])[0]))
                titles.add(deezer.bare(track["title"]))
                recent.append(None)
                queue.append({"new": True, "track": track, "score": None, "parts": {}, "why": ["New to you, from YouTube Music's radio for this song"]})
                continue
            unheard = []
        if not spaced and len(queue) < 10:  # a small library: repeating an artist beats stopping early
            spaced = fits
        if not spaced:
            break
        best = max(((SEED_PULL * score + FLOW * library.match(previous, song)[0] + dice.uniform(0, 0.05), score, song, parts)
                    for score, song, parts in spaced), key=lambda r: r[0])
        _, score, song, parts = best
        queue.append({"new": False, "id": song["id"], "score": round(min(1, score), 3), "parts": parts,
                      "why": reasons(library, seed, song, parts)})
        used[song["artist_key"]] += 1
        titles.add(song["bare"])
        recent.append(song["artist_key"])
        previous = song
    return queue


def reasons(library, seed, song, parts):
    """The strongest reasons a song was picked, in plain words."""
    found = []
    if (parts["artists"] or 0) >= 0.5:
        if seed["artist_key"] == song["artist_key"]:
            text = "Same artist"
        elif seed["credits"] & song["credits"]:
            text = "Shares an artist"
        else:
            text = "Similar artists" if parts["artists"] >= 0.7 else "Same circle of artists"
        found.append((WEIGHTS["artists"] * parts["artists"], text))
    shared = sorted(seed["genres"] & song["genres"], key=lambda g: -library.rarity.get(g, 0))
    if shared:
        found.append((WEIGHTS["genre"] * parts["genre"], f"Both {shared[0] if shared[0].isupper() else shared[0].lower()}"))
    if (parts["sound"] or 0) >= 0.55:
        found.append((WEIGHTS["sound"] * parts["sound"], f"Sounds alike ({round(seed['tempo'])} and {round(song['tempo'])} BPM)"))
    if (parts["subject"] or 0) >= 0.5:
        theme = max(seed["subjects"].keys() & song["subjects"].keys(),
                    key=lambda t: seed["subjects"][t] * song["subjects"][t] * library.theme_rarity.get(t, 1))
        found.append((WEIGHTS["subject"] * parts["subject"], "Both instrumental" if theme == "instrumental" else f"Both about {theme}"))
    if parts["together"] >= 0.15:
        times = library.pairs[seed["id"]][song["id"]]
        found.append((TOGETHER * parts["together"], f"You've played them together {times} time{'s' if times > 1 else ''}"))
    if parts.get("radio"):
        found.append((RADIO * parts["radio"], "YouTube Music pairs them too"))
    if song["rating"] >= 4:
        found.append((0.04, f"You gave it {song['rating']} stars"))
    return [text for _, text in sorted(found, reverse=True)[:3]] or ["Closest match left in your library"]
