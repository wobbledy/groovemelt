import io
import json
import sqlite3
import time
import wave
import zipfile

import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient

from groovemelt import db, deezer, discover, genres, library, listen, main, metrolist, similar, takeout, ytlive
from tests.fake_metrolist import TOKEN, FakeMetrolist


@pytest.fixture
def app(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DATA_DIR", tmp_path)
    monkeypatch.setenv("GROOVEMELT_BACKGROUND", "0")
    monkeypatch.setattr(genres, "fill", lambda progress, **k: {})
    main.failures.update(count=0, until=0.0)
    main.jobs = main.Jobs()
    with TestClient(main.app) as client:
        assert client.post("/api/login", json={"password": "correct horse"}).status_code == 200
        yield client


def wait_job(client):
    for _ in range(200):
        state = client.get("/api/job").json()
        if not state["running"]:
            return state
        time.sleep(0.02)
    raise AssertionError("job never finished")


def songs(client, **rules):
    return client.post("/api/songs/search", json=rules).json()["songs"]


def watch(title, video, channel, when, header="YouTube Music"):
    return {"header": header, "title": f"Watched {title}", "titleUrl": f"https://www.youtube.com/watch?v={video}",
            "subtitles": [{"name": channel}], "time": when}


HISTORY = [
    watch("Three Little Birds", "aaaaaaaaaaa", "Bob Marley & The Wailers - Topic", "2026-12-01T18:00:00.123Z"),
    watch("Three Little Birds", "aaaaaaaaaaa", "Bob Marley & The Wailers - Topic", "2026-12-02T18:00:00Z"),
    watch("Kendrick Lamar - HUMBLE. (Official Video)", "bbbbbbbbbbb", "KendrickLamarVEVO", "2026-12-02T19:00:00Z", "YouTube"),
    watch("HUMBLE.", "ccccccccccc", "Kendrick Lamar - Topic", "2026-12-03T19:00:00Z"),
    watch("How to fix a DNS server", "ddddddddddd", "Some IT Guy", "2026-12-03T20:00:00Z", "YouTube"),
    {"header": "YouTube", "title": "Watched a video that has been removed", "time": "2026-12-03T21:00:00Z"},
    {**watch("Buy now (Official Video)", "eeeeeeeeeee", "Brand", "2026-12-03T21:00:00Z", "YouTube"), "details": [{"name": "From Google Ads"}]},
]


def upload_zip(client, files):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as archive:
        for name, text in files.items():
            archive.writestr(name, text)
    assert client.post("/api/import/takeout", files={"file": ("takeout.zip", buffer.getvalue())}).status_code == 200
    state = wait_job(client)
    assert not state["error"], state
    return state["result"]


ROOT = "Takeout/YouTube and YouTube Music"


def test_takeout_json_keeps_music_and_merges_the_same_song(app):
    result = upload_zip(app, {f"{ROOT}/history/watch-history.json": json.dumps(HISTORY)})
    assert (result["plays_added"], result["skipped_videos"], result["removed_videos"]) == (4, 1, 1)
    found = {s["title"]: s for s in songs(app)}
    assert set(found) == {"Three Little Birds", "HUMBLE."}
    assert found["HUMBLE."]["plays"] == 2 and found["HUMBLE."]["artist"] == "Kendrick Lamar"
    assert found["HUMBLE."]["video_id"] == "ccccccccccc"  # the YouTube Music version wins over the music video
    again = upload_zip(app, {f"{ROOT}/history/watch-history.json": json.dumps(HISTORY)})
    assert again["plays_added"] == 0 and again["plays_already_there"] == 4


def test_takeout_html_matches_json_times(app):
    cell = ('<div class="outer-cell mdl-cell"><div class="mdl-grid"><div class="header-cell"><p class="mdl-typography--title">YouTube Music<br></p></div>'
            '<div class="content-cell mdl-cell mdl-cell--6-col mdl-typography--body-1">Watched\u00a0<a href="https://music.youtube.com/watch?v=aaaaaaaaaaa">Three Little Birds</a><br>'
            '<a href="https://www.youtube.com/channel/UC1">Bob Marley &amp; The Wailers - Topic</a><br>Dec 1, 2026, 12:00:00\u202fPM CST<br></div></div></div>')
    result = upload_zip(app, {f"{ROOT}/history/watch-history.html": f"<html><body>{cell}</body></html>"})
    assert result["plays_added"] == 1
    result = upload_zip(app, {f"{ROOT}/history/watch-history.json": json.dumps(HISTORY[:1])})
    assert result["plays_already_there"] == 1  # same moment, so not counted twice


def test_takeout_library_and_playlists(app):
    result = upload_zip(app, {
        f"{ROOT}/playlists/Road trip-videos.csv": "Video ID,Playlist Video Creation Timestamp\naaaaaaaaaaa,2025-01-01T00:00:00+00:00\nzzzzzzzzzzz,2025-01-01T00:00:00+00:00\n",
        f"{ROOT}/playlists/playlists.csv": "Playlist ID,Title\nPL1,Road trip\n",
        f"{ROOT}/music (library and uploads)/music library songs.csv": "Video ID,Song Title,Album Title,Artist Name 1,Artist Name 2\nfffffffffff,Pass the Dutchie,The Youth of Today,Musical Youth,\n",
        f"{ROOT}/history/watch-history.json": json.dumps(HISTORY),
    })
    assert result["playlists"] == 1 and result["unnamed_playlist_songs"] == 1
    playlist = next(p for p in app.get("/api/playlists").json() if p["name"] == "Road trip")
    assert playlist["songs"] == 1
    assert songs(app, q="dutchie")[0]["album"] == "The Youth of Today"


def test_bad_files_explain_themselves(app):
    app.post("/api/import/takeout", files={"file": ("photo.jpg", b"nope")})
    assert "Takeout" in wait_job(app)["error"]
    app.post("/api/import/takeout", files={"file": ("watch-history.json", b"[{")})
    assert "damaged" in wait_job(app)["error"]
    assert not list(db.DATA_DIR.glob("upload-*"))


def test_same_song_rules():
    same = lambda a, b: db.match_key(*a) == db.match_key(*b)
    assert same(("HUMBLE. (Official Music Video)", "Kendrick Lamar"), ("HUMBLE.", "Kendrick Lamar"))
    assert same(("Location (feat. Someone) [Official Audio]", "The Khalid"), ("Location", "Khalid"))
    assert same(("Is This Love (2020 Remaster)", "Beyoncé"), ("Is This Love", "Beyonce"))
    assert not same(("Levels (Skrillex Remix)", "Avicii"), ("Levels", "Avicii"))
    assert not same(("Redemption Song (Live)", "Bob Marley"), ("Redemption Song", "Bob Marley"))
    assert not same(("你好", "A"), ("再见", "A"))
    assert db.clean_title("(Official Video)") == "(Official Video)"


def seed(count=5):
    with db.writing() as con:
        ids = [db.upsert_song(con, title=f"Song {n}", artists=[f"Artist {n % 2}"], video_id=f"video{n:06d}", rank=3) for n in range(count)]
        for n, song in enumerate(ids):
            for play in range(count - n):
                con.execute("INSERT INTO plays(song_id,played_at,day,source) VALUES(?,?,?,'takeout')", (song, f"2026-12-0{play + 1}T00:00:00Z", f"2026-12-0{play + 1}"))
        db.recount(con)
    return ids


def test_rating_queue_and_scenario_playlists(app):
    ids = seed()
    assert [s["id"] for s in app.get("/api/queue").json()["songs"]] == ids  # most played first
    tag = app.get("/api/overview").json()["tags"][0]
    assert tag["name"] == "Driving"
    changed = app.patch("/api/songs", json={"ids": [ids[0]], "change": {"rating": 5, "favorite": True, "add_tags": [tag["id"]]}}).json()["song"]
    assert (changed["rating"], changed["favorite"], changed["tags"]) == (5, 1, [tag["id"]])
    app.patch("/api/songs", json={"ids": [ids[1]], "change": {"skipped": True}})
    assert [s["id"] for s in app.get("/api/queue").json()["songs"]] == ids[2:]
    assert [s["id"] for s in app.get("/api/queue?mode=likely").json()["songs"]] == [ids[2], ids[4]]  # same artist
    lists = {p["name"]: p["songs"] for p in app.get("/api/playlists").json()}
    assert lists["Driving"] == 1 and lists["Favorites"] == 1 and lists["Workout"] == 0
    assert app.patch("/api/songs", json={"ids": ids, "change": {"rating": 9}}).status_code == 400


def test_shuffled_playlist_order_is_stable_until_reshuffled(app):
    seed(40)
    new = app.post("/api/playlists", json={"name": "Mix", "rules": {"sort": "shuffle", "limit": 20}}).json()["id"]
    order = lambda: [s["id"] for s in app.get(f"/api/playlists/{new}").json()["songs"]]
    first = order()
    assert len(first) == 20 and first == order() and first != sorted(first)
    app.patch(f"/api/playlists/{new}", json={"reshuffle": True})
    assert order() != first


def test_deleting_a_scenario_never_leaves_a_match_everything_playlist(app):
    seed()
    tag = app.get("/api/overview").json()["tags"][0]["id"]
    app.delete(f"/api/tags/{tag}")
    assert "Driving" not in [p["name"] for p in app.get("/api/playlists").json()]


def test_manual_playlist_edit_order_export(app):
    ids = seed()
    new = app.post("/api/playlists", json={"name": "Mine", "songs": ids[:3]}).json()["id"]
    app.patch(f"/api/playlists/{new}", json={"songs": [ids[2], ids[0], ids[1]]})
    app.patch(f"/api/playlists/{new}", json={"add": [ids[4], ids[0]], "remove": [ids[1]]})
    assert [s["id"] for s in app.get(f"/api/playlists/{new}").json()["songs"]] == [ids[2], ids[0], ids[4]]
    m3u = app.get(f"/api/playlists/{new}/export.m3u").text
    assert m3u.startswith("#EXTM3U\n#EXTINF:-1,Artist 0 - Song 2\nhttps://music.youtube.com/watch?v=video000002")
    assert "Song 2" in app.get(f"/api/playlists/{new}/export.csv").text


def test_fixing_details_merges_duplicates(app):
    ids = seed(3)
    app.patch("/api/songs", json={"ids": [ids[2]], "change": {"rating": 4}})
    answer = app.put(f"/api/songs/{ids[2]}/details", json={"title": "Song 0", "artist": "Artist 0"}).json()
    assert answer["merged"] and answer["song"]["id"] == ids[0] and answer["song"]["rating"] == 4
    assert len(songs(app)) == 2


def test_devices_play_control_and_send(app):
    ids = seed()
    fake = FakeMetrolist()
    bad = app.post("/api/devices", json={"name": "Pixel", "url": fake.url, "token": "wrong"})
    assert bad.status_code == 502 and "token" in bad.json()["error"]
    device = app.post("/api/devices", json={"name": "Pixel", "url": fake.url.removeprefix("http://"), "token": TOKEN}).json()["id"]
    assert app.post(f"/api/devices/{device}/play", json={"songs": ids[:3]}).json()["queued_songs"] == 3
    with db.reading() as con:
        owned = con.execute("SELECT video_id FROM songs WHERE id=?", (ids[0],)).fetchone()[0]
    mix = [owned, "newsong0001", "not a video!"]  # a mix can hold songs that aren't in the library
    assert app.post(f"/api/devices/{device}/play", json={"videos": mix}).json()["queued_songs"] == 2
    app.post(f"/api/devices/{device}/play", json={"songs": ids[:3]})
    now = app.post(f"/api/devices/{device}/control", json={"action": "next"}).json()
    assert now["library_song"]["id"] == ids[1]
    new = app.post("/api/playlists", json={"name": "Mine", "songs": ids[:3]}).json()["id"]
    assert app.post(f"/api/devices/{device}/send/{new}").json() == {"added": 3, "extra": 0, "updated": False}
    app.patch(f"/api/playlists/{new}", json={"add": [ids[3]], "remove": [ids[0]]})
    assert app.post(f"/api/devices/{device}/send/{new}").json() == {"added": 1, "extra": 1, "updated": True}
    fake.playlists.clear()  # deleted inside Metrolist, so the next send makes it again
    assert app.post(f"/api/devices/{device}/send/{new}").json()["added"] == 3
    fake.server.shutdown(); fake.server.server_close()
    down = app.get(f"/api/devices/{device}/now")
    assert down.status_code == 200 and "Open Metrolist" in down.json()["error"]  # being off is normal
    assert app.post(f"/api/devices/{device}/control", json={"action": "next"}).status_code == 502


def test_metrolist_plays_are_logged_once_each(app):
    tracker = metrolist.PlayTracker()
    song = {"video_id": "newsong0001", "title": "EARFQUAKE", "artists": "Tyler, The Creator", "duration_seconds": 190}
    at = lambda position, playing=True: tracker.update({"song": song, "is_playing": playing, "position_seconds": position})
    assert at(10) is None and at(35) == song and at(100) is None
    assert at(5) is None and at(40) == song  # played again
    assert at(5) is None and at(40, playing=False) is None
    metrolist.log_play(song, 35)
    found = songs(app, q="earfquake")[0]
    assert found["plays"] == 1 and found["artist"] == "Tyler, The Creator"


class FakeYouTube:
    def __init__(self):
        self.playlists = [{"playlistId": "LM", "title": "Liked Music"}, {"playlistId": "PL1", "title": "Roots"}]

    def track(self, video, title, **more):
        return {"videoId": video, "title": title, "artists": [{"name": "Burning Spear"}], "album": {"name": "Marcus Garvey"},
                "duration_seconds": 207, "thumbnails": [{"url": "https://lh3.googleusercontent.com/x=w60-h60-l90"}], **more}

    def get_liked_songs(self, limit): return {"tracks": [self.track("spear000001", "Slavery Days")]}
    def get_library_playlists(self, limit): return self.playlists
    def get_playlist(self, playlist, limit): return {"tracks": [self.track("spear000002", "Marcus Garvey"), self.track(None, "Gone")]}
    def get_history(self): return [self.track("spear000001", "Slavery Days", played="Today"), self.track("spear000002", "Marcus Garvey", played="Last week")]


def test_live_sync_mirrors_without_double_counting(app):
    api = FakeYouTube()
    first = ytlive.sync("{}", api=api)
    assert (first["liked"], first["playlists"], first["plays_added"]) == (1, 1, 1)
    assert ytlive.sync("{}", api=api)["plays_added"] == 0
    liked = songs(app, liked=True)
    assert [s["title"] for s in liked] == ["Slavery Days"] and liked[0]["thumb"].endswith("=w360-h360-l90")
    roots = next(p for p in app.get("/api/playlists").json() if p["name"] == "Roots")
    assert app.patch(f"/api/playlists/{roots['id']}", json={"name": "x"}).status_code == 400
    copy = app.post("/api/playlists", json={"name": "Mine", "copy_of": roots["id"]}).json()["id"]
    api.playlists = [{"playlistId": "PL2", "title": "Other"}]
    ytlive.sync("{}", api=api)
    names = [p["name"] for p in app.get("/api/playlists").json()]
    assert "Roots" not in names and "Mine" in names
    assert len(app.get(f"/api/playlists/{copy}").json()["songs"]) == 2


COOKIE = "SID=abc; __Secure-3PAPISID=secret/value; X=1"


@pytest.mark.parametrize("pasted", [
    COOKIE,
    f"POST /youtubei/v1/browse HTTP/2\nHost: music.youtube.com\nCookie: {COOKIE}\nX-Goog-AuthUser: 1",
    f"cookie\n{COOKIE}\nx-goog-authuser\n1",
    f"curl 'https://music.youtube.com/youtubei/v1/browse' -H 'x-goog-authuser: 1' -b '{COOKIE}' --data-raw '{{}}'",
    f'curl ^"https://music.youtube.com/x^" ^\n -H ^"x-goog-authuser: 1^" ^\n -b ^"{COOKIE}^" ^\n --data-raw ^"x^"',
    f'fetch("https://music.youtube.com/x", {{\n "headers": {{\n "x-goog-authuser": "1",\n "cookie": "{COOKIE}"\n }}\n}});',
])
def test_every_way_of_copying_a_session(pasted):
    parsed = json.loads(ytlive.parse_session(pasted))
    assert parsed["cookie"] == COOKIE
    assert parsed["x-goog-authuser"] == ("0" if pasted == COOKIE else "1")


def test_session_works_with_the_real_library():
    from ytmusicapi.auth.auth_parse import determine_auth_type, parse_auth_str
    from ytmusicapi.auth.types import AuthType
    headers, _ = parse_auth_str(ytlive.parse_session(COOKIE))
    assert determine_auth_type(headers) == AuthType.BROWSER


def fake_web(request):
    """Answers like Deezer and LRCLIB do, for a few made-up songs."""
    url, params = request.url, request.url.params
    catalog = {  # title: (artist, artist id, album id)
        "HUMBLE.": ("Kendrick Lamar", 1, 7), "DNA.": ("Kendrick Lamar", 1, 7), "Pepas": ("Farruko", 2, 8),
        "Worth It": ("Stick Figure", 3, 9), "Habit": ("The Movement", 4, 9), "Awake": ("Tycho", 5, 10)}
    if url.path == "/search":
        q = params["q"].lower()
        return httpx.Response(200, json={"data": [
            {"title": t, "artist": {"name": a, "id": i}, "album": {"id": al}, "preview": f"https://clips.test/{i}.wav"}
            for t, (a, i, al) in catalog.items() if a.lower() in q and t.lower().strip(".") in q]})
    if url.path.startswith("/album/"):
        named = {"7": ["Rap/Hip Hop"], "8": ["Rap/Hip Hop", "Reggaeton", "Reggae"], "9": ["Reggae"], "10": ["Alternative", "Electro"]}
        return httpx.Response(200, json={"genres": {"data": [{"name": n} for n in named[url.path.split("/")[-1]]]}})
    if url.path.endswith("/related"):
        near = {"3": ["The Movement", "Rebelution"], "4": ["Stick Figure", "Rebelution"]}
        return httpx.Response(200, json={"data": [{"name": n} for n in near.get(url.path.split("/")[2], [])]})
    if url.host == "clips.test":
        return httpx.Response(200, content=wav(beat_track({"3": 90, "4": 92}.get(url.path[1], 140))))
    if url.host == "lrclib.net":
        words = {"Worth It": "smoke weed ganja spliff puff " * 8, "Habit": "roll weed smoke herb pass " * 8}
        name = params["track_name"]
        if name == "Awake":
            return httpx.Response(200, json=[{"trackName": name, "instrumental": True, "plainLyrics": None}])
        return httpx.Response(200, json=[{"trackName": name, "plainLyrics": words[name]}] if name in words else [])
    return httpx.Response(404, json={})


def beat_track(bpm, seconds=12):
    """A kick on every beat over quiet noise."""
    rate, dice = listen.RATE, np.random.default_rng(1)
    audio = dice.normal(0, 0.01, rate * seconds)
    t = np.arange(rate // 8) / rate
    kick = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 30) + dice.normal(0, 0.2, len(t)) * np.exp(-t * 200)
    for start in np.arange(0, seconds - 0.2, 60 / bpm):
        at = int(start * rate)
        audio[at:at + len(kick)] += kick
    return audio.astype(np.float32)


def wav(audio):
    out = io.BytesIO()
    with wave.open(out, "wb") as file:
        file.setnchannels(1); file.setsampwidth(2); file.setframerate(listen.RATE)
        file.writeframes((np.clip(audio, -1, 1) * 32767).astype("<i2").tobytes())
    return out.getvalue()


@pytest.fixture
def web(monkeypatch):
    monkeypatch.setattr(deezer, "_last", [-1e9])
    monkeypatch.setattr(deezer.time, "sleep", lambda s: None)
    return httpx.Client(transport=httpx.MockTransport(fake_web))


def test_genres(tmp_path, monkeypatch, web):
    monkeypatch.setattr(db, "DATA_DIR", tmp_path)
    db.init()
    with db.writing() as con:
        for title, artist in (("HUMBLE.", "Kendrick Lamar"), ("DNA.", "Kendrick Lamar"), ("x", "Nobody"), ("Pepas", "Farruko")):
            db.upsert_song(con, title=title, artists=[artist])
        db.set_setting(con, "genre:farruko", "none")  # missed by the first version's search, so tried again
    assert genres.fill(http=web) == {"artists_found": 2, "artists_checked": 3}
    assert genres.fill(http=web)["artists_checked"] == 0  # doesn't ask again
    with db.reading() as con:
        assert [r[0] for r in con.execute("SELECT genre_auto FROM songs ORDER BY id")] == ["Hip hop", "Hip hop", "", "Latin"]


@pytest.mark.parametrize("bpm", [72, 90, 104, 128, 140])
def test_hears_the_tempo(bpm):
    heard = listen.hear(wav(beat_track(bpm)))["tempo"]
    assert min(abs(heard / bpm - m) for m in (0.5, 1, 2)) < 0.02


def test_sound_puts_like_with_like():
    dice = np.random.default_rng(0)
    as_song = lambda a: {**(m := listen.measure(a)), "sound": [(v - x) / s for v, x, s in zip(m["sound"], similar.SOUND_MEAN, similar.SOUND_SPREAD)]}
    slow, slow_too, hiss = as_song(beat_track(90)), as_song(beat_track(92)), as_song(dice.normal(0, 0.3, listen.RATE * 12).astype(np.float32))
    assert similar.Library.sound(slow, slow_too) > 0.9 > 0.3 > similar.Library.sound(slow, hiss)
    assert listen.hear(wav(np.zeros(listen.RATE * 12))) is None


def test_reads_the_subject():
    found = listen.subjects("pass the weed and smoke the ganja by the ocean in the sunshine " * 6)
    assert max(found, key=found.get) == "getting high"
    assert listen.subjects("la la la") == {}


def add_songs(*pairs):
    with db.writing() as con:
        return {t: db.upsert_song(con, title=t, artists=[a], video_id=f"vid{n:08d}", rank=3) for n, (t, a) in enumerate(pairs)}


def test_mix_follows_the_signals(app, web, monkeypatch):
    ids = add_songs(("Worth It", "Stick Figure"), ("HUMBLE.", "Kendrick Lamar"), ("Habit", "The Movement"), ("Awake", "Tycho"), ("Pepas", "Farruko"))
    for song in ids.values():
        assert listen.study(web, song)
    monkeypatch.setattr(ytlive, "radio", lambda video: [
        {"video_id": "newsong0001", "title": "Island Feeling", "artists": ["Rebelution"], "album": "", "duration": 200, "thumb": None}])
    mix = app.post("/api/mix", json={"song_id": ids["Worth It"], "dice": 1, "new_songs": True}).json()
    first, new = mix["items"][0], [i for i in mix["items"] if i["new"]]
    assert first["song"]["title"] == "Habit" and first["score"] > 0.8
    assert "Similar artists" in first["why"] and first["parts"]["subject"] > 0.8
    assert [i["song"]["title"] for i in new] == ["Island Feeling"]
    assert mix["seed"]["genre"] == "Reggae"
    assert all(not i["new"] for i in app.post("/api/mix", json={"song_id": ids["Worth It"], "new_songs": False}).json()["items"])
    saved = app.post("/api/mix/save", json={"name": "Kept", "songs": [{"id": ids["Worth It"]}, new[0]["song"]]}).json()["id"]
    assert [s["title"] for s in app.get(f"/api/playlists/{saved}").json()["songs"]] == ["Worth It", "Island Feeling"]
    progress = app.get("/api/listening").json()
    assert (progress["songs"], progress["studied"], progress["heard"], progress["read"]) == (6, 5, 5, 3)


def test_mix_respects_taste_and_variety(app, monkeypatch):
    monkeypatch.setattr(ytlive, "radio", lambda video: [{"video_id": "goneforever", "title": "Gone", "artists": ["X"], "album": "", "duration": 1, "thumb": None}])
    monkeypatch.setattr(listen, "study", lambda http, song: True)
    ids = add_songs(*[(f"Tune {n}", f"Band {n % 6}") for n in range(40)], ("Tune 0 (Remix)", "Band 3"), ("Gone", "X"))
    app.post("/api/songs/delete", json={"ids": [ids["Gone"]]})
    app.patch("/api/songs", json={"ids": list(ids.values())[:40], "change": {"genre": "Reggae"}})
    app.patch("/api/songs", json={"ids": [ids["Tune 1"]], "change": {"rating": 1}})
    items = app.post("/api/mix", json={"song_id": ids["Tune 0"], "size": 15}).json()["items"]
    titles, bands = [i["song"]["title"] for i in items], [i["song"]["artist"] for i in items]
    assert len(items) >= 10 and len(set(titles)) == len(titles)
    assert not {"Tune 0", "Tune 0 (Remix)", "Tune 1", "Gone"} & set(titles)
    assert max(bands.count(b) for b in bands) <= similar.PER_ARTIST
    assert all(bands[n] not in bands[max(0, n - similar.ARTIST_GAP):n] for n in range(len(bands)))


def test_songs_played_together_attract(app):
    ids = add_songs(("A", "One"), ("B", "Two"), ("C", "Three"))
    with db.writing() as con:
        for n in range(3):
            for minute, song in ((0, "A"), (4, "B")):
                con.execute("INSERT INTO plays(song_id,played_at,day,source) VALUES(?,?,?,'takeout')", (ids[song], f"2026-12-0{n+1}T10:0{minute}:00Z", f"2026-12-0{n+1}"))
        con.execute("INSERT INTO plays(song_id,played_at,day,source) VALUES(?,'2026-12-01T20:00:00Z','2026-12-01','takeout')", (ids["C"],))
        lib = similar.Library(con)
    assert lib.together(lib.songs[ids["A"]], lib.songs[ids["B"]]) == 0.75 and lib.together(lib.songs[ids["A"]], lib.songs[ids["C"]]) == 0


def test_mix_works_offline(app, monkeypatch):
    def down(*a): raise httpx.ConnectError("offline")
    monkeypatch.setattr(listen, "study", down)
    monkeypatch.setattr(ytlive, "_read_radio", down)
    ids = add_songs(("A", "Same"), ("B", "Same"), ("C", "Other"))
    assert [i["song"]["title"] for i in app.post("/api/mix", json={"song_id": ids["A"]}).json()["items"]] == ["B"]


def test_sign_in_is_required_and_other_sites_are_refused(app):
    fresh = TestClient(main.app)
    assert fresh.get("/api/overview").status_code == 401
    assert fresh.get("/api/backup").status_code == 401
    assert app.post("/api/sync", headers={"Origin": "https://evil.example"}).status_code == 403
    for _ in range(5):
        assert fresh.post("/api/login", json={"password": "wrong"}).status_code == 401
    assert fresh.post("/api/login", json={"password": "correct horse"}).status_code == 429


def test_backup_has_songs_but_no_secrets(app, tmp_path):
    seed()
    with db.writing() as con:
        db.set_setting(con, "yt_session", "SUPERSECRETCOOKIE")
        con.execute("INSERT INTO devices(name,url,token) VALUES('Pixel','http://x','SUPERSECRETTOKEN')")
    raw = app.get("/api/backup").content
    assert b"SUPERSECRET" not in raw
    (tmp_path / "copy.db").write_bytes(raw)
    assert sqlite3.connect(tmp_path / "copy.db").execute("SELECT COUNT(*) FROM songs").fetchone()[0] == 5


def test_stats(app):
    seed()
    data = app.get("/api/stats").json()
    assert data["totals"] == {"plays": 15, "songs": 5, "artists": 2, "new_songs": 5} and data["previous"] is None
    assert data["artists"][0]["name"] == "Artist 0" and data["songs"][0]["period_plays"] == 5
    assert data["artists"][0]["video_id"] == "video000000"
    # Song 0 plays on Dec 1 to 5, song 1 on Dec 1 to 4, and so on
    assert app.get("/api/stats/timeline").json()["days"] == [[f"2026-12-0{n}", 6 - n] for n in range(1, 6)]
    part = app.get("/api/stats?start=2026-12-03&end=2026-12-04").json()
    assert part["totals"] == {"plays": 5, "songs": 3, "artists": 2, "new_songs": 0}
    assert part["previous"] == 9  # Dec 1 and 2
    assert app.get("/api/stats?start=2026-12-02&end=2026-12-04").json()["previous"] is None  # not enough history before
    assert app.get("/api/stats?start=2027-01-01&end=2027-01-02").json()["totals"]["plays"] == 0
    assert app.get("/api/stats?start=2026-12-05&end=2026-12-01").status_code == 400
    assert app.get("/api/stats?start=nonsense").status_code == 422


def test_large_history_is_quick(app):
    from datetime import datetime, timedelta
    start = datetime(2022, 1, 1)
    rows = [watch(f"Track {n % 6000}", f"v{n % 6000:010d}", f"Band {n % 700} - Topic", (start + timedelta(minutes=n * 30)).isoformat() + "Z") for n in range(60000)]
    begin = time.monotonic()
    path = db.DATA_DIR / "watch-history.json"
    path.write_text(json.dumps(rows))
    assert takeout.import_file(path, "watch-history.json")["plays_added"] == 60000
    assert time.monotonic() - begin < 60
    begin = time.monotonic()
    songs(app, q="track 12", sort="plays"); app.get("/api/playlists"); app.get("/api/stats")
    assert time.monotonic() - begin < 3


@pytest.mark.parametrize("title, artists, expected", [
    ("The Distance", ["CAKE", "24M views"], ("The Distance", ["CAKE"])),
    ("Calm Down", ["Selena Gomez", "Rema", "1.5B views"], ("Calm Down", ["Selena Gomez", "Rema"])),
    ("Canabliss - Freak It", ["SSKWAN", "175K views"], ("Freak It", ["Canabliss"])),
    ("Hozier - Too Sweet (Subtronics Flip)", ["Dubstep uNk"], ("Too Sweet (Subtronics Flip)", ["Hozier"])),
    ("Arctic Monkeys - Do I Wanna Know (YDG Remix)", ["YDG"], ("Do I Wanna Know (YDG Remix)", ["Arctic Monkeys", "YDG"])),
    ("21 Savage, Offset, Metro Boomin - Ric Flair Drip", ["21 Savage"], ("Ric Flair Drip", ["21 Savage", "Offset", "Metro Boomin"])),
    ("Big Sean ft. E-40 - IDFWU", ["Dabllex"], ("IDFWU (feat. E-40)", ["Big Sean"])),
    ("Dancin - Krono Remix (feat. Luvli)", ["Aaron Smith"], ("Dancin (Krono Remix) (feat. Luvli)", ["Aaron Smith"])),
    ("Dawn Song - Stick Figure", ["Stick Figure"], ("Dawn Song", ["Stick Figure"])),
    ("tofubeats - TONIGHT(free DL)", ["tofubeats"], ("TONIGHT", ["tofubeats"])),
    ("LEVEL UP", ["Bazanji"], ("LEVEL UP", ["Bazanji"])),
    ("Passenger | Let Her Go (Official Video)", ["Passenger"], ("Let Her Go", ["Passenger"])),
    ("Hoodie Allen - \"No Faith In Brooklyn (ft. Jhameel)\"", ["Hoodie Allen"], ("No Faith In Brooklyn (feat. Jhameel)", ["Hoodie Allen"])),
    ("Closer ft. Halsey (Live)", ["The Chainsmokers"], ("Closer (feat. Halsey) (Live)", ["The Chainsmokers"])),
    ("Rock 'n' Roll", ["Someone"], ("Rock 'n' Roll", ["Someone"])),
    ("2 Of Amerikaz Most Wanted", ["2Pac"], ("2 Of Amerikaz Most Wanted", ["2Pac"])),
])
def test_tidying_video_names(title, artists, expected):
    assert db.tidy(title, artists) == expected


def test_existing_library_is_tidied_once_and_backed_up(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DATA_DIR", tmp_path)
    db.init()
    with db.writing() as con:
        def add(title, artist, rank=3, album="", video=None):
            return con.execute(
                "INSERT INTO songs(match_key,artist_key,title,artist,album,video_id,video_rank,created_at,rating) VALUES(?,?,?,?,?,?,?,?,4)",
                (db.match_key(title, artist), db.artist_key(artist), title, artist, album, video, rank, db.now_iso())).lastrowid
        cake, mine = add("The Distance", "CAKE, 24M views"), add("My - Name", "My Artist, 5K views", rank=4)
        album = add("Some - Song", "Tycho", album="Epoch")
        twin = add("The Distance", "CAKE", album="Fashion Nugget", video="albumvideo1")
        db.set_setting(con, "names_tidied", None)
    db.init()
    with db.reading() as con:
        found = {r["id"]: (r["title"], r["artist"]) for r in con.execute("SELECT * FROM songs")}
        assert ("The Distance", "CAKE") in found.values() and len(found) == 3  # the video and album version became one
        assert found[mine] == ("My - Name", "My Artist, 5K views")  # corrected by hand, so left alone
        assert found[album] == ("Some - Song", "Tycho")
        assert con.execute("SELECT video_id FROM songs WHERE artist='CAKE'").fetchone()[0] == "albumvideo1"
    copy = sqlite3.connect(tmp_path / "groovemelt-before-names-3.db")
    assert copy.execute("SELECT artist FROM songs WHERE id=?", (cake,)).fetchone()[0] == "CAKE, 24M views"


def test_corrected_names_survive_a_sync(app):
    api = FakeYouTube()
    messy = {"videoId": "o0Wvn-9BXVc", "title": "Kim Dotcom - Megaupload Song HD", "artists": [{"name": "MrKimDotcom"}, {"name": "9M views"}]}
    api.get_liked_songs = lambda limit: {"tracks": [messy]}
    ytlive.sync("{}", api=api)
    ytlive.sync("{}", api=api)
    song = songs(app, liked=True)[0]
    assert (song["title"], song["artist"]) == ("Megaupload Song", "Kim Dotcom")
    app.put(f"/api/songs/{song['id']}/details", json={"title": "Mega", "artist": "Kim"})
    ytlive.sync("{}", api=api)
    assert songs(app, liked=True)[0]["title"] == "Mega"


def test_deleted_songs_stay_deleted_until_put_back(app):
    api = FakeYouTube()
    ytlive.sync("{}", api=api)
    song = songs(app, q="slavery")[0]
    tag = app.get("/api/overview").json()["tags"][0]["id"]
    app.patch("/api/songs", json={"ids": [song["id"]], "change": {"rating": 5, "add_tags": [tag]}})
    mine = app.post("/api/playlists", json={"name": "Mine", "songs": [song["id"]]}).json()["id"]
    before = songs(app, q="slavery")[0]
    deleted = app.post("/api/songs/delete", json={"ids": [song["id"]]}).json()["deleted"]

    ytlive.sync("{}", api=api)  # still liked on YouTube Music
    upload_zip(app, {f"{ROOT}/history/watch-history.json": json.dumps([watch("Slavery Days", "otherlink01", "Burning Spear - Topic", "2026-12-01T18:00:00Z")])})
    metrolist.log_play({"video_id": "spear000001", "title": "Slavery Days", "artists": "Burning Spear"}, 35)
    assert songs(app, q="slavery") == []
    assert app.get(f"/api/playlists/{mine}").json()["songs"] == []
    assert [s["title"] for s in app.get("/api/deleted").json()["songs"]] == ["Slavery Days"]

    app.post("/api/deleted/restore", json={"songs": deleted})
    assert songs(app, q="slavery")[0] == before
    assert len(app.get(f"/api/playlists/{mine}").json()["songs"]) == 1
    assert app.get("/api/deleted").json()["songs"] == []


def test_deleted_youtube_playlist_stays_away_but_its_songs_remain(app):
    api = FakeYouTube()
    ytlive.sync("{}", api=api)
    roots = next(p for p in app.get("/api/playlists").json() if p["name"] == "Roots")
    assert app.delete(f"/api/playlists/{roots['id']}").status_code == 200
    ytlive.sync("{}", api=api)
    assert "Roots" not in [p["name"] for p in app.get("/api/playlists").json()]
    assert songs(app, q="marcus")
    app.post("/api/deleted/restore", json={"playlists": ["PL1"]})
    ytlive.sync("{}", api=api)
    assert "Roots" in [p["name"] for p in app.get("/api/playlists").json()]


def test_library_by_when_it_was_played(app):
    ids = seed()  # song 0 played Dec 1 to 5, song 1 Dec 1 to 4, and so on
    data = app.post("/api/songs/search", json={"played_from": "2026-12-03", "played_to": "2026-12-04", "sort": "plays"}).json()
    assert data["total"] == 3 and [(s["id"], s["period_plays"]) for s in data["songs"]] == [(ids[0], 2), (ids[1], 2), (ids[2], 1)]
    assert "period_plays" not in songs(app)[0]
    assert app.get("/api/overview").json()["years"] == ["2026"]


def test_later_name_updates_only_polish(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DATA_DIR", tmp_path)
    db.init()
    with db.writing() as con:
        db.upsert_song(con, title="Wu-Tang Saga - Part 5", artists=["Wu-Tang Clan"], video_id="a" * 11, rank=1)
        db.upsert_song(con, title="Roses ft. ROZES", artists=["The Chainsmokers"], video_id="b" * 11, rank=1)
        db.set_setting(con, "names_tidied", "2")
    db.init()
    with db.reading() as con:
        assert [tuple(r) for r in con.execute("SELECT title, artist FROM songs ORDER BY id")] == [
            ("Wu-Tang Saga - Part 5", "Wu-Tang Clan"), ("Roses (feat. ROZES)", "The Chainsmokers")]


def test_playlists_from_a_file(tmp_path, monkeypatch):
    monkeypatch.setattr(db, "DATA_DIR", tmp_path)
    db.init()
    ids = add_songs(("A", "One"), ("B", "Two"))
    (tmp_path / library.PLAYLIST_FILE).write_text(json.dumps([
        {"name": "Fresh", "videos": ["vid00000001", "gone0000000", "vid00000000"]}, {"name": "driving", "videos": ["vid00000000"]}]))
    library.add_playlists_from_file()
    library.add_playlists_from_file()  # the file is gone, so nothing is added twice
    with db.reading() as con:
        rows = con.execute("SELECT p.name, s.song_id FROM playlists p JOIN playlist_songs s ON s.playlist_id=p.id ORDER BY s.position").fetchall()
        assert [tuple(r) for r in rows] == [("Fresh", ids["B"]), ("Fresh", ids["A"])]
        assert con.execute("SELECT COUNT(*) FROM playlists WHERE name='driving' COLLATE NOCASE").fetchone()[0] == 1


def test_listens_again_once_it_can(app, web, monkeypatch):
    ids = add_songs(("Worth It", "Stick Figure"),)
    real = listen.miniaudio
    monkeypatch.setattr(listen, "miniaudio", None)
    listen.recheck()
    listen.study(web, ids["Worth It"])
    assert (app.get("/api/listening").json()["studied"], app.get("/api/listening").json()["heard"]) == (1, 0)
    monkeypatch.setattr(listen, "miniaudio", real)
    listen.recheck()
    assert app.get("/api/listening").json()["studied"] == 0
    listen.study(web, ids["Worth It"])
    listen.recheck()  # only happens once
    assert (app.get("/api/listening").json()["studied"], app.get("/api/listening").json()["heard"]) == (1, 1)


def test_playing_on_this_computer_counts(app):
    ids = add_songs(("Worth It", "Stick Figure"),)
    video = "vid00000000"
    song = app.post("/api/plays", json={"video_id": video, "title": "Worth It", "artist": "Stick Figure", "duration": 200, "position": 31}).json()["song"]
    assert song["id"] == ids["Worth It"] and song["plays"] == 1
    new = app.post("/api/plays", json={"video_id": "brandnew001", "title": "Island Feeling", "artist": "Rebelution", "position": 30}).json()["song"]
    assert new["title"] == "Island Feeling" and new["plays"] == 1
    assert app.post("/api/plays", json={"video_id": "nope"}).status_code == 400
    with db.reading() as con:
        assert {r[0] for r in con.execute("SELECT source FROM plays")} == {"computer"}
    app.post("/api/songs/delete", json={"ids": [ids["Worth It"]]})
    assert app.post("/api/plays", json={"video_id": video, "title": "Worth It", "artist": "Stick Figure"}).json()["song"] is None


def test_page_may_only_embed_youtube(app):
    headers = app.get("/").headers
    assert "frame-src https://www.youtube.com;" in headers["content-security-policy"] and "script-src 'self' https://www.youtube.com;" in headers["content-security-policy"]
    assert headers["referrer-policy"] == "strict-origin-when-cross-origin"


def test_finds_another_upload(app, monkeypatch):
    class Search:
        def search(self, query, filter, limit):
            artist = [{"name": "Rebelution"}]
            return {"songs": [
                {"videoId": "refused0001", "title": "Feeling Alright", "artists": artist},
                {"videoId": "live0000001", "title": "Feeling Alright (Live)", "artists": artist},
                {"videoId": "someoneelse", "title": "Feeling Alright", "artists": [{"name": "Joe Cocker"}]},
                {"videoId": "album000001", "title": "Feeling Alright", "artists": artist}],
                "videos": [{"videoId": "video000001", "title": "Rebelution - Feeling Alright", "artists": artist}]}[filter]
    monkeypatch.setattr("ytmusicapi.YTMusic", Search)
    ask = lambda: app.get("/api/alternates", params={"video_id": "refused0001", "title": "Feeling Alright", "artist": "Rebelution"}).json()["videos"]
    assert ask() == ["album000001", "video000001"]
    monkeypatch.setattr(Search, "search", lambda *a, **k: 1 / 0)
    assert ask() == []


def test_knows_its_own_computer(app):
    asked = lambda visitor, address: main.same_computer(type("R", (), {"client": type("C", (), {"host": visitor}), "url": type("U", (), {"hostname": address})}))
    assert asked("127.0.0.1", "0.0.0.0") and asked("192.168.1.20", "192.168.1.20") and not asked("192.168.1.31", "192.168.1.20")


def test_lyrics_alone_never_match_and_names_are_shared(app, monkeypatch):
    """Bob Marley once led to Poker Face, because he had no genre and both songs were about love."""
    monkeypatch.setattr(ytlive, "radio", lambda video: [])
    monkeypatch.setattr(listen, "study", lambda http, song: True)
    ids = add_songs(("One Love", "Bob Marley"), ("Jamming", "Bob Marley & The Wailers"), ("Bad Boys", "Inner Circle"), ("Poker Face", "Lady Gaga"), ("Roar", "Katy Perry"))
    with db.writing() as con:
        for title, genre in (("Jamming", "Reggae"), ("Bad Boys", "Reggae"), ("Poker Face", "Pop"), ("Roar", "Pop")):
            con.execute("UPDATE songs SET genre_auto=? WHERE id=?", (genre, ids[title]))
        for title in ids:
            con.execute("INSERT OR REPLACE INTO song_traits(song_id, genres, subjects, studied_at) VALUES(?,'[]','{\"love\": 1.0}','x')", (ids[title],))
    items = app.post("/api/mix", json={"song_id": ids["One Love"]}).json()["items"]
    assert [i["song"]["title"] for i in items] == ["Jamming", "Bad Boys"]


def test_radio_artists_count_too(app, monkeypatch):
    monkeypatch.setattr(listen, "study", lambda http, song: True)
    monkeypatch.setattr(ytlive, "radio", lambda video: [{"video_id": "otherother1", "title": "Not Owned", "artists": ["Friend"], "album": "", "duration": 1, "thumb": None}])
    ids = add_songs(("Seed", "One"), ("By A Friend", "Friend"), ("By A Stranger", "Stranger"))
    items = app.post("/api/mix", json={"song_id": ids["Seed"], "new_songs": False}).json()["items"]
    assert [i["song"]["title"] for i in items] == ["By A Friend"]


def test_home(app):
    ids = add_songs(*[(f"Tune {n}", f"Band {n % 6}") for n in range(30)])
    app.patch("/api/songs", json={"ids": [ids["Tune 3"]], "change": {"rating": 1}})
    with db.writing() as con:
        for n, i in enumerate(ids.values()):
            con.execute("UPDATE songs SET genre_auto='Reggae', plays=5, last_played=? WHERE id=?", (f"2026-01-{n % 28 + 1:02d}T10:00:00Z", i))
    home = app.get("/api/home").json()
    shown = [s["title"] for c in home["crates"] for s in c["songs"]]
    assert home["latest"]["title"] == "Tune 27" and len(shown) == len(set(shown)) and "Tune 3" not in shown and "Tune 27" not in shown
    assert [c["key"] for c in home["crates"]][:2] == ["recent", "forgotten"]
    assert home == app.get("/api/home").json()
    assert app.get(f"/api/songs/{ids['Tune 1']}/feel").json() == {}


def test_looks_up_the_right_version():
    class Search:
        def search(self, query, filter, limit):
            t = lambda v, title, artist: {"videoId": v, "title": title, "artists": [{"name": artist}], "album": {"name": "X"}, "duration_seconds": 9, "thumbnails": [{"url": "https://x/y"}]}
            return [t("live", "Ripple (Live at the Fillmore)", "Grateful Dead"), t("cover", "Ripple", "Somebody Else"), t("album", "Ripple (2013 Remaster)", "Grateful Dead"), t("mix", "Ripple (Big Remix)", "Grateful Dead")]
    assert ytlive.look_up(Search(), "Ripple", "Grateful Dead")["video_id"] == "album"
    assert ytlive.look_up(Search(), "Ripple (Big Remix)", "Grateful Dead")["video_id"] == "mix"
    assert ytlive.look_up(Search(), "Box of Rain", "Grateful Dead") is None


def test_bundled_playlists(app):
    lists = json.loads(library.BUNDLED.read_text(encoding="utf-8"))
    assert all(len({tuple(s) for s in p["songs"]}) == len(p["songs"]) and all(len(s) == 2 for s in p["songs"]) for p in lists)
    calls = []

    def find(title, artist):
        calls.append(title)
        return None if title == "Ripple" else {"title": title, "artists": [artist], "video_id": f"v{len(calls):010d}", "album": "", "duration": 100, "thumb": None}
    with pytest.raises(RuntimeError):
        library.add_bundled_playlists(lambda t, a: None)
    library.add_bundled_playlists(find)
    first = len(calls)
    made = {p["name"]: p for p in app.get("/api/playlists").json()}
    assert made["Mellow Trip"]["songs"] == 39 and {"Peak Time", "Full Send Trip"} <= made.keys()
    app.delete(f"/api/playlists/{made['Peak Time']['id']}")
    library.add_bundled_playlists(find)  # done once, and a deleted one stays away
    assert len(calls) == first and "Peak Time" not in {p["name"] for p in app.get("/api/playlists").json()}


def test_seeking_waits_for_a_metrolist_that_can(app):
    phone = FakeMetrolist({"vid00000000": {"title": "A", "artists": "One"}})
    device = app.post("/api/devices", json={"name": "Pixel", "url": phone.url, "token": TOKEN}).json()["id"]
    assert app.post(f"/api/devices/{device}/seek", json={"position": 42.7}).json() == {"unsupported": True}
    phone.op_play({"video_ids": ["vid00000000"]})

    def set_playback(body):
        phone.position = body["position_seconds"]
        return phone.op_now_playing({})
    phone.op_set_playback = set_playback
    assert app.post(f"/api/devices/{device}/seek", json={"position": 42.7}).json()["position_seconds"] == 42


def track(n, title, artist, album="Album"):
    return {"video_id": f"found{n:06d}", "title": title, "artists": [artist], "album": album, "duration": 200, "thumb": None}


def test_discovery_adds_songs_that_fit(app, monkeypatch):
    ids = add_songs(("Loved", "Mine"), ("Bad", "Hated"), ("Owned", "Friend"), ("Gone", "X"))
    app.patch("/api/songs", json={"ids": [ids["Loved"]], "change": {"rating": 5}})
    app.patch("/api/songs", json={"ids": [ids["Bad"]], "change": {"rating": 1}})
    app.post("/api/songs/delete", json={"ids": [ids["Gone"]]})
    asked = []
    monkeypatch.setattr(ytlive, "radio", lambda video, wait=7: asked.append(video) or [
        track(1, "Owned", "Friend"), track(2, "Gone", "X"), track(3, "More", "Hated"), track(4, "Fan Upload", "Someone", ""),
        track(5, "Nice (Live)", "Stage"), track(6, "Fresh", "New Band"), track(7, "Second", "New Band"), track(8, "Also", "Other Band")])
    state = app.get("/api/discovery").json()
    assert not state["on"] and state["songs"] == [] and not app.get("/api/overview").json()["discovery"]
    app.patch("/api/discovery", json={"on": True})
    assert app.post("/api/discovery/find").json() == {"added": 2}
    assert asked == [db_video(ids["Loved"])]
    found = app.get("/api/discovery").json()
    assert found["on"] and {(s["title"], s["because"]) for s in found["songs"]} == {("Fresh", "Loved"), ("Also", "Loved")}
    fresh, also = (next(s["id"] for s in found["songs"] if s["title"] == t) for t in ("Fresh", "Also"))
    app.patch("/api/songs", json={"ids": [fresh], "change": {"rating": 4}})  # rated, so it's simply one of yours now
    app.post("/api/songs/delete", json={"ids": [also]})
    left = app.get("/api/discovery").json()
    assert left["songs"] == [] and left["kept"] == 1
    assert app.post("/api/discovery/find").json() == {"added": 1}  # Second: Fresh is owned now, and Also stays gone
    assert [s["title"] for s in app.get("/api/discovery").json()["songs"]] == ["Second"]


def db_video(song_id):
    with db.reading() as con:
        return con.execute("SELECT video_id FROM songs WHERE id=?", (song_id,)).fetchone()[0]


def test_mixes_stay_in_the_library_unless_discovery_is_on(app, monkeypatch):
    monkeypatch.setattr(listen, "study", lambda http, song: True)
    monkeypatch.setattr(ytlive, "radio", lambda video, wait=7: [track(1, "Stranger", "Nobody")])
    ids = add_songs(*[(f"Tune {n}", f"Band {n}") for n in range(6)])
    app.patch("/api/songs", json={"ids": list(ids.values()), "change": {"genre": "Reggae"}})
    mix = lambda: [i["new"] for i in app.post("/api/mix", json={"song_id": ids["Tune 0"]}).json()["items"]]
    assert not any(mix())
    app.patch("/api/discovery", json={"on": True})
    assert any(mix())


def test_discovery_waits_its_turn(app, monkeypatch):
    finder = discover.Finder()
    assert not finder.due()
    app.patch("/api/discovery", json={"on": True})
    assert finder.due()
    with db.writing() as con:
        db.set_setting(con, "discovery_last", db.now_iso())
    assert not finder.due()
    with db.writing() as con:
        db.set_setting(con, "discovery_last", "2026-01-01T00:00:00Z")
    assert finder.due()
    ids = add_songs(*[(f"Find {n}", f"Act {n}") for n in range(discover.WAITING)])
    with db.writing() as con:
        con.execute("UPDATE songs SET plays=0")
        con.executemany("INSERT INTO discoveries VALUES(?,?,'')", [(i, db.now_iso()) for i in ids.values()])
    assert not finder.due() and app.get("/api/discovery").json()["holding"]
    monkeypatch.setattr(ytlive, "radio", lambda video, wait=7: [])
    assert app.post("/api/discovery/find").status_code == 502


def test_adding_the_same_metrolist_again_only_changes_its_token(app):
    fake = FakeMetrolist()
    first, again = (app.post("/api/devices", json={"name": n, "url": fake.url, "token": TOKEN}).json()["id"] for n in ("Pixel", "Phone"))
    assert first == again and [d["name"] for d in app.get("/api/overview").json()["devices"]] == ["Phone"]
