"""Talks to Metrolist's Remote API (14.2 and later) and logs what it plays."""
import threading
import time
from datetime import datetime, timedelta, timezone

import httpx

from . import db


class DeviceProblem(Exception):
    """Something about the device the user can act on."""


class NotOffered(DeviceProblem):
    """This version of Metrolist doesn't have that command."""


def call(device, operation, arguments=None, timeout=20.0):
    try:
        response = httpx.post(
            f"{device['url']}/api/v1/{operation}",
            json=arguments or {},
            headers={"Authorization": f"Bearer {device['token']}"},
            timeout=httpx.Timeout(timeout, connect=4.0),
            trust_env=False,  # it's on the home network, so never send it through a proxy
        )
    except httpx.ConnectError:
        raise DeviceProblem(f"Can't reach Metrolist on {device['name']}. Open Metrolist there and check its Remote API is on.") from None
    except httpx.TimeoutException:
        raise DeviceProblem(f"Metrolist on {device['name']} didn't answer in time.") from None
    except httpx.HTTPError:
        raise DeviceProblem(f"The connection to {device['name']} dropped.") from None
    if response.status_code == 401:
        raise DeviceProblem(f"{device['name']} rejected the token. Add a new client in Metrolist and paste its token here.")
    if response.status_code == 403:
        raise DeviceProblem(f"{device['name']} only accepts its own requests. Turn on Allow other devices in Metrolist's Remote API settings.")
    if response.status_code == 404 and operation != "now_playing":
        raise NotOffered(f"The Metrolist on {device['name']} can't do that yet.")
    try:
        data = response.json()
    except ValueError:
        raise DeviceProblem(f"The address for {device['name']} answered, but it isn't Metrolist.") from None
    if response.status_code != 200:
        message = data.get("error") if isinstance(data, dict) else None
        raise DeviceProblem(f"Metrolist: {message or 'the request failed.'}")
    return data


class PlayTracker:
    """Decides when a song counts as played: 30 seconds in, or half of a shorter song. Repeats count again."""

    def __init__(self):
        self.video, self.position, self.logged = None, 0, False

    def update(self, state):
        song = state.get("song") or {}
        video, position = song.get("video_id"), state.get("position_seconds") or 0
        if video != self.video or position < self.position - 20:
            self.video, self.logged = video, False
        self.position = position
        duration = state.get("duration_seconds") or song.get("duration_seconds") or 0
        needed = min(30, duration / 2) if duration else 30
        if video and not self.logged and state.get("is_playing") and position >= needed:
            self.logged = True
            return song
        return None


def log_play(song, position, source="metrolist"):
    started = datetime.now(timezone.utc) - timedelta(seconds=position)
    with db.writing() as con:
        song_id = db.upsert_song(
            con, title=song.get("title") or "Unknown", artists=db.split_artists(con, song.get("artists") or ""),
            video_id=song["video_id"], album=song.get("album") or "", duration=song.get("duration_seconds"), rank=3,
            upload=not song.get("album"),
        )
        if not song_id:
            return None  # deleted by the user
        day = db.local_day(started)
        con.execute("DELETE FROM plays WHERE song_id=? AND day=? AND source='live'", (song_id, day))
        con.execute(
            "INSERT OR IGNORE INTO plays(song_id, played_at, day, source) VALUES(?,?,?,?)",
            (song_id, db.to_iso(started), day, source),
        )
        db.recount(con, song_id)
    return song_id


class Watcher(threading.Thread):
    """Checks each device in the background so plays are logged without the app being open."""

    def __init__(self):
        super().__init__(daemon=True, name="metrolist-watcher")
        self.trackers, self.next_check, self.stop = {}, {}, threading.Event()

    def run(self):
        while not self.stop.wait(5):
            try:
                self.check()
            except Exception as error:  # keep watching whatever happens
                print(f"Watcher: {error}", flush=True)

    def check(self):
        with db.reading() as con:
            devices = con.execute("SELECT * FROM devices WHERE log_plays=1 GROUP BY url").fetchall()  # added twice still counts once
        for device in devices:
            if time.monotonic() < self.next_check.get(device["id"], 0):
                continue
            wait = 60
            try:
                state = call(device, "now_playing", timeout=6)
                wait = 15 if state.get("is_playing") else 45
                tracker = self.trackers.setdefault(device["id"], PlayTracker())
                song = tracker.update(state)
                if song:
                    log_play(song, tracker.position)
            except DeviceProblem:
                pass
            self.next_check[device["id"]] = time.monotonic() + wait
