"""The web server: sign-in, the JSON API the app uses, and background jobs."""
import csv
import hashlib
import hmac
import io
import json
import os
import random
import re
import secrets
import sqlite3
import sys
import tempfile
import threading
import time
from contextlib import asynccontextmanager
from datetime import date, datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import Body, FastAPI, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.background import BackgroundTask

from . import db, deezer, discover, genres, library, listen, metrolist, similar, takeout, ytlive

STATIC = Path(__file__).parent / "static"
COOKIE = "groovemelt_session"
SYNC_HOURS = 6


# ---------- background jobs ----------

class Jobs:
    """Runs one long task at a time and remembers how the last one went."""

    def __init__(self):
        self.lock = threading.Lock()
        self.state = {"running": False, "name": None, "text": "", "result": None, "error": None, "finished_at": None}

    def start(self, name, work):
        with self.lock:
            if self.state["running"]:
                return False
            self.state = {"running": True, "name": name, "text": "Starting", "result": None, "error": None, "finished_at": None}
        threading.Thread(target=self._run, args=(work,), daemon=True, name=f"job-{name}").start()
        return True

    def _run(self, work):
        result = error = None
        try:
            result = work(lambda text: self.state.update(text=text))
        except (takeout.ImportProblem, ytlive.SyncProblem, RuntimeError) as problem:
            error = str(problem)
        except Exception as problem:
            print(f"Job {self.state['name']} failed: {problem!r}", flush=True)
            error = f"Something went wrong ({type(problem).__name__}). The server log has the details."
        self.state.update(result=result, error=error, finished_at=db.now_iso(), running=False)


jobs = Jobs()
stopping = threading.Event()
listener = None


def sync_job(progress):
    with db.reading() as con:
        session = db.get_setting(con, "yt_session")
    if not session:
        raise ytlive.SyncProblem("Connect YouTube Music first.")
    result = ytlive.sync(session, progress)
    try:  # quick when there's nothing new, since artists already looked up are skipped
        result["genres"] = genres.fill(progress)
    except RuntimeError as problem:
        result["genre_problem"] = str(problem)
    return result


def scheduler():
    """Syncs every few hours, which is often enough to catch each day's history."""
    while not stopping.wait(60):
        try:
            with db.reading() as con:
                on = db.get_setting(con, "yt_session") and db.get_setting(con, "auto_sync", "1") == "1"
                last = max(db.get_setting(con, "yt_last_sync", ""), db.get_setting(con, "yt_last_try", ""))
            if not on:
                continue
            if last:
                then = datetime.strptime(last, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
                if (datetime.now(timezone.utc) - then).total_seconds() < SYNC_HOURS * 3600:
                    continue
            if jobs.start("sync", sync_job):
                with db.writing() as con:
                    db.set_setting(con, "yt_last_try", db.now_iso())
        except Exception as error:
            print(f"Scheduler: {error!r}", flush=True)


def bundled_playlists():
    """Finds the songs for the playlists that come with the app. If YouTube Music can't be reached, tries again in a while."""
    while not stopping.wait(5):
        try:
            from ytmusicapi import YTMusic
            client = YTMusic()  # signed out: this only searches

            def find(title, artist):
                stopping.wait(0.3)
                return ytlive.look_up(client, title, artist)
            return library.add_bundled_playlists(find, stopping.is_set)
        except Exception as error:
            print(f"Playlists: {error!r}", flush=True)
            if stopping.wait(1800):
                return


@asynccontextmanager
async def lifespan(app):
    global listener
    db.init()
    password = os.environ.get("GROOVEMELT_PASSWORD")
    if password:
        with db.writing() as con:
            if not db.get_setting(con, "password"):
                db.set_setting(con, "password", hash_password(password))
    try:
        library.add_playlists_from_file()
    except Exception as error:  # a bad file shouldn't stop the app from starting
        print(f"Couldn't add the playlists in {library.PLAYLIST_FILE}: {error!r}", flush=True)
    port = sys.argv[sys.argv.index("--port") + 1] if "--port" in sys.argv[:-1] else "8090"
    print(f"\n  Open Groovemelt at http://localhost:{port}\n", flush=True)
    watcher, listener, finder = metrolist.Watcher(), listen.Listener(), discover.Finder()
    if os.environ.get("GROOVEMELT_BACKGROUND", "1") == "1":
        watcher.start()
        listener.start()
        finder.start()
        threading.Thread(target=scheduler, daemon=True, name="scheduler").start()
        threading.Thread(target=bundled_playlists, daemon=True, name="playlists").start()
    yield
    watcher.stop.set()
    listener.stop.set()
    finder.stop.set()
    stopping.set()


app = FastAPI(title="Groovemelt", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


# ---------- sign-in ----------

def hash_password(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"{salt.hex()}:{digest.hex()}"


def password_matches(password, stored):
    return hmac.compare_digest(hash_password(password, bytes.fromhex(stored.split(":")[0])), stored)


def token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


OPEN_PATHS = {"/api/session", "/api/login", "/api/health"}
failures = {"count": 0, "until": 0.0}


@app.middleware("http")
async def guard(request: Request, call_next):
    path = request.url.path
    if path.startswith("/api/"):
        if request.method not in ("GET", "HEAD"):
            origin = request.headers.get("origin")
            if origin and urlsplit(origin).netloc != request.headers.get("host"):
                return JSONResponse({"error": "Requests from other sites aren't allowed."}, 403)
        if path not in OPEN_PATHS and not signed_in(request):
            return JSONResponse({"error": "Sign in first."}, 401)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"  # YouTube won't play without knowing the site
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline';"
        " script-src 'self' https://www.youtube.com; frame-src https://www.youtube.com; frame-ancestors 'none'"
    )
    if path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    elif not path.endswith(".woff2"):
        response.headers["Cache-Control"] = "no-cache"
    return response


def signed_in(request):
    token = request.cookies.get(COOKIE)
    if not token:
        return False
    with db.reading() as con:
        return con.execute("SELECT 1 FROM sessions WHERE token_hash=?", (token_hash(token),)).fetchone() is not None


@app.exception_handler(HTTPException)
async def http_error(request, error):
    return JSONResponse({"error": error.detail}, error.status_code)


@app.exception_handler(metrolist.DeviceProblem)
async def device_error(request, error):
    return JSONResponse({"error": str(error)}, 502)


@app.exception_handler(ytlive.SyncProblem)
async def sync_error(request, error):
    return JSONResponse({"error": str(error)}, 400)


@app.get("/api/health")
def health():
    return {"ok": True, "app": "groovemelt"}


@app.get("/api/session")
def session(request: Request):
    with db.reading() as con:
        return {"has_password": bool(db.get_setting(con, "password")), "signed_in": signed_in(request), "same_computer": same_computer(request)}


def same_computer(request):
    """Whether the browser runs on the computer the server runs on."""
    visitor = request.client.host if request.client else ""
    return visitor in ("127.0.0.1", "::1") or visitor == request.url.hostname


@app.post("/api/login")
def login(request: Request, response: Response, body: dict = Body(...)):
    """Signs in. The very first call sets the password."""
    password = str(body.get("password") or "")
    if time.monotonic() < failures["until"]:
        raise HTTPException(429, "Too many wrong passwords. Wait a minute and try again.")
    with db.writing() as con:
        stored = db.get_setting(con, "password")
        if not stored:
            if len(password) < 8:
                raise HTTPException(400, "Use at least 8 characters.")
            db.set_setting(con, "password", hash_password(password))
        elif not password_matches(password, stored):
            failures["count"] += 1
            if failures["count"] >= 5:
                failures.update(count=0, until=time.monotonic() + 60)
            raise HTTPException(401, "That password isn't right.")
        failures["count"] = 0
        token = secrets.token_urlsafe(32)
        con.execute("INSERT INTO sessions VALUES(?,?)", (token_hash(token), db.now_iso()))
    secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    response.set_cookie(COOKIE, token, max_age=365 * 86400, httponly=True, samesite="strict", secure=secure)
    return {"ok": True, "app": "groovemelt"}


@app.post("/api/logout")
def logout(request: Request, response: Response):
    with db.writing() as con:
        con.execute("DELETE FROM sessions WHERE token_hash=?", (token_hash(request.cookies[COOKIE]),))
    response.delete_cookie(COOKIE)
    return {"ok": True, "app": "groovemelt"}


# ---------- songs ----------

@app.get("/api/overview")
def overview():
    with db.reading() as con:
        count = lambda condition: con.execute(f"SELECT COUNT(*) c FROM songs WHERE {condition}").fetchone()["c"]
        return {
            "songs": count("1=1"), "rated": count("rating>0"), "favorites": count("favorite=1"),
            "tags": [dict(r) for r in con.execute(
                "SELECT t.id, t.name, (SELECT COUNT(*) FROM song_tags s WHERE s.tag_id=t.id) songs FROM tags t"
                " ORDER BY position, id")],
            "genres": [dict(r) for r in con.execute(
                f"SELECT {library.GENRE} name, COUNT(*) songs FROM songs s GROUP BY 1 ORDER BY songs DESC")],
            "years": [r["y"] for r in con.execute("SELECT DISTINCT substr(day,1,4) y FROM plays ORDER BY y DESC")],
            "discovery": discover.is_on(con),
            "devices": [dict(r) for r in con.execute("SELECT id, name, url, log_plays FROM devices ORDER BY id")],
            "youtube": {
                "connected": bool(db.get_setting(con, "yt_session")),
                "last_sync": db.get_setting(con, "yt_last_sync"),
                "auto": db.get_setting(con, "auto_sync", "1") == "1",
            },
        }


@app.post("/api/songs/search")
def search_songs(body: dict = Body(...)):
    limit = max(1, min(int(body.get("limit") or 100), 200))
    with db.reading() as con:
        total, songs = library.search(con, body, body.get("sort", "plays"), limit, max(0, int(body.get("offset") or 0)))
    return {"total": total, "songs": songs}


@app.get("/api/home")
def home():
    with db.reading() as con:
        return library.home(con)


@app.get("/api/songs/{song_id}/feel")
def feel(song_id: int):
    with db.reading() as con:
        return library.feel(con, song_id)


@app.get("/api/queue")
def queue(mode: str = "most_played"):
    with db.reading() as con:
        return library.rating_queue(con, mode)


def change_songs(con, ids, change):
    """Applies the same change to one or many songs."""
    marks = ",".join("?" * len(ids))
    if "rating" in change:
        rating = int(change["rating"])
        if not 0 <= rating <= 5:
            raise HTTPException(400, "Ratings go from 1 to 5.")
        con.execute(
            f"UPDATE songs SET rating=?, rated_at=? WHERE id IN ({marks})", (rating, db.now_iso() if rating else None, *ids)
        )
    if "favorite" in change:
        con.execute(f"UPDATE songs SET favorite=? WHERE id IN ({marks})", (int(bool(change["favorite"])), *ids))
    if "skipped" in change:
        con.execute(f"UPDATE songs SET skipped_at=? WHERE id IN ({marks})", (db.now_iso() if change["skipped"] else None, *ids))
    if "genre" in change:
        con.execute(f"UPDATE songs SET genre_user=? WHERE id IN ({marks})", (str(change["genre"] or "").strip()[:60], *ids))
    if "note" in change:
        con.execute(f"UPDATE songs SET note=? WHERE id IN ({marks})", (str(change["note"] or "")[:2000], *ids))
    for tag in change.get("add_tags") or []:
        con.executemany("INSERT OR IGNORE INTO song_tags VALUES(?,?)", [(i, int(tag)) for i in ids])
    for tag in change.get("remove_tags") or []:
        con.execute(f"DELETE FROM song_tags WHERE tag_id=? AND song_id IN ({marks})", (int(tag), *ids))


@app.patch("/api/songs")
def update_songs(body: dict = Body(...)):
    ids = [int(i) for i in body.get("ids") or []][:5000]
    if not ids:
        raise HTTPException(400, "Choose at least one song.")
    with db.writing() as con:
        for start in range(0, len(ids), 500):
            change_songs(con, ids[start:start + 500], body.get("change") or {})
        return {"changed": len(ids), "song": library.get_song(con, ids[0]) if len(ids) == 1 else None}


@app.post("/api/songs/delete")
def delete_songs(body: dict = Body(...)):
    """Removes songs for good as far as syncing goes. The answer's ids can be used to put them back."""
    with db.writing() as con:
        return {"deleted": db.delete_songs(con, [int(i) for i in body.get("ids") or []][:5000])}


@app.get("/api/deleted")
def list_deleted():
    with db.reading() as con:
        return {
            "songs": [dict(r) for r in con.execute("SELECT id, title, artist, deleted_at FROM deleted_songs ORDER BY id DESC")],
            "playlists": [dict(r) for r in con.execute("SELECT yt_id, name FROM deleted_playlists ORDER BY deleted_at DESC")],
        }


@app.post("/api/deleted/restore")
def restore_deleted(body: dict = Body(...)):
    with db.writing() as con:
        for yt_id in body.get("playlists") or []:
            con.execute("DELETE FROM deleted_playlists WHERE yt_id=?", (str(yt_id),))
        return {"restored": db.restore_songs(con, [int(i) for i in body.get("songs") or []])}


@app.put("/api/songs/{song_id}/details")
def edit_details(song_id: int, body: dict = Body(...)):
    title, artist = str(body.get("title") or "").strip(), str(body.get("artist") or "").strip()
    if not title:
        raise HTTPException(400, "A song needs a title.")
    with db.writing() as con:
        if not library.get_song(con, song_id):
            raise HTTPException(404, "That song is gone.")
        # Rank 4 keeps later syncs from undoing a correction made by hand.
        con.execute("UPDATE songs SET title=?, artist=?, video_rank=4 WHERE id=?", (title, artist, song_id))
        names = db.split_artists(con, artist)
        kept = db.rename_song(con, song_id, title, names[0] if names else "")
        return {"song": library.get_song(con, kept), "merged": kept != song_id}


@app.post("/api/artists/genre")
def artist_genre(body: dict = Body(...)):
    with db.writing() as con:
        row = con.execute("SELECT artist_key FROM songs WHERE id=?", (int(body["song_id"]),)).fetchone()
        if not row:
            raise HTTPException(404, "That song is gone.")
        changed = con.execute(
            "UPDATE songs SET genre_user=? WHERE artist_key=?", (str(body.get("genre") or "").strip()[:60], row["artist_key"])
        ).rowcount
    return {"changed": changed}


# ---------- scenarios ----------

@app.post("/api/tags")
def add_tag(body: dict = Body(...)):
    name = str(body.get("name") or "").strip()[:40]
    if not name:
        raise HTTPException(400, "Give the scenario a name.")
    with db.writing() as con:
        try:
            tag = con.execute(
                "INSERT INTO tags(name, position) VALUES(?, (SELECT COALESCE(MAX(position),0)+1 FROM tags))", (name,)
            ).lastrowid
        except sqlite3.IntegrityError:
            raise HTTPException(409, f"You already have a scenario called {name}.")
        if body.get("playlist", True):
            con.execute(
                "INSERT INTO playlists(name, kind, rules, created_at) VALUES(?,'smart',?,?)",
                (name, json.dumps({"tags": [tag], "sort": "shuffle", "limit": 100}), db.now_iso()),
            )
    return {"id": tag}


@app.patch("/api/tags/{tag_id}")
def rename_tag(tag_id: int, body: dict = Body(...)):
    name = str(body.get("name") or "").strip()[:40]
    if not name:
        raise HTTPException(400, "Give the scenario a name.")
    with db.writing() as con:
        try:
            con.execute("UPDATE tags SET name=? WHERE id=?", (name, tag_id))
        except sqlite3.IntegrityError:
            raise HTTPException(409, f"You already have a scenario called {name}.")
    return {"ok": True, "app": "groovemelt"}


@app.delete("/api/tags/{tag_id}")
def delete_tag(tag_id: int):
    with db.writing() as con:
        # Remove it from playlist rules too. A playlist built only on this scenario would otherwise match everything.
        for row in con.execute("SELECT id, rules FROM playlists WHERE kind='smart'").fetchall():
            rules = json.loads(row["rules"])
            if tag_id in (rules.get("tags") or []):
                rules["tags"] = [t for t in rules["tags"] if t != tag_id]
                if rules["tags"]:
                    con.execute("UPDATE playlists SET rules=? WHERE id=?", (json.dumps(rules), row["id"]))
                else:
                    con.execute("DELETE FROM playlists WHERE id=?", (row["id"],))
        con.execute("DELETE FROM tags WHERE id=?", (tag_id,))
    return {"ok": True, "app": "groovemelt"}


# ---------- playlists ----------

RULE_KEYS = {
    "tags", "tags_all", "genres", "min_rating", "unrated", "favorite", "liked", "min_plays", "not_played_days",
    "sort", "limit", "q", "untagged",
}


def find_playlist(con, playlist_id):
    row = con.execute("SELECT * FROM playlists WHERE id=?", (playlist_id,)).fetchone()
    if not row:
        raise HTTPException(404, "That playlist is gone.")
    return row


@app.get("/api/playlists")
def list_playlists():
    with db.reading() as con:
        out = []
        for row in con.execute("SELECT * FROM playlists ORDER BY kind='youtube', name COLLATE NOCASE"):
            songs = library.playlist_songs(con, row)
            out.append({
                "id": row["id"], "name": row["name"], "kind": row["kind"], "songs": len(songs),
                "seconds": sum(s["duration"] or 0 for s in songs),
                "covers": [{"thumb": s["thumb"], "video_id": s["video_id"]} for s in songs[:4]],
            })
        return out


@app.get("/api/playlists/{playlist_id}")
def get_playlist(playlist_id: int):
    with db.reading() as con:
        row = find_playlist(con, playlist_id)
        sent = con.execute("SELECT device_id, sent_at FROM device_playlists WHERE playlist_id=?", (playlist_id,)).fetchall()
        return {
            "id": row["id"], "name": row["name"], "kind": row["kind"], "rules": json.loads(row["rules"]),
            "songs": library.playlist_songs(con, row), "sent": {r["device_id"]: r["sent_at"] for r in sent},
        }


@app.post("/api/playlists")
def create_playlist(body: dict = Body(...)):
    name = str(body.get("name") or "").strip()[:120]
    if not name:
        raise HTTPException(400, "Give the playlist a name.")
    smart = body.get("rules") is not None
    rules = {k: v for k, v in (body.get("rules") or {}).items() if k in RULE_KEYS}
    with db.writing() as con:
        playlist = con.execute(
            "INSERT INTO playlists(name, kind, rules, created_at) VALUES(?,?,?,?)",
            (name, "smart" if smart else "manual", json.dumps(rules), db.now_iso()),
        ).lastrowid
        source = body.get("copy_of")
        ids = [s["id"] for s in library.playlist_songs(con, find_playlist(con, int(source)))] if source else body.get("songs") or []
        con.executemany(
            "INSERT OR IGNORE INTO playlist_songs VALUES(?,?,?)", [(playlist, int(s), i) for i, s in enumerate(ids)]
        )
    return {"id": playlist}


@app.patch("/api/playlists/{playlist_id}")
def change_playlist(playlist_id: int, body: dict = Body(...)):
    with db.writing() as con:
        row = find_playlist(con, playlist_id)
        if row["kind"] == "youtube":
            raise HTTPException(400, "This one mirrors YouTube Music. Make your own copy to change it.")
        if str(body.get("name") or "").strip():
            con.execute("UPDATE playlists SET name=? WHERE id=?", (body["name"].strip()[:120], playlist_id))
        if row["kind"] == "smart":
            if "rules" in body:
                rules = {k: v for k, v in body["rules"].items() if k in RULE_KEYS}
                con.execute("UPDATE playlists SET rules=? WHERE id=?", (json.dumps(rules), playlist_id))
            if body.get("reshuffle"):
                con.execute("UPDATE playlists SET seed=? WHERE id=?", (random.randrange(1, 2**31), playlist_id))
            return {"ok": True, "app": "groovemelt"}
        if "songs" in body:  # the full new order
            con.execute("DELETE FROM playlist_songs WHERE playlist_id=?", (playlist_id,))
            con.executemany(
                "INSERT OR IGNORE INTO playlist_songs VALUES(?,?,?)",
                [(playlist_id, int(s), i) for i, s in enumerate(body["songs"])],
            )
        added = 0
        for song in body.get("add") or []:
            added += con.execute(
                "INSERT OR IGNORE INTO playlist_songs VALUES(?,?,(SELECT COALESCE(MAX(position),-1)+1 FROM playlist_songs"
                " WHERE playlist_id=?))", (playlist_id, int(song), playlist_id)
            ).rowcount
        for song in body.get("remove") or []:
            con.execute("DELETE FROM playlist_songs WHERE playlist_id=? AND song_id=?", (playlist_id, int(song)))
    return {"ok": True, "added": added}


@app.delete("/api/playlists/{playlist_id}")
def delete_playlist(playlist_id: int):
    with db.writing() as con:
        row = find_playlist(con, playlist_id)
        if row["yt_id"]:  # remember it, or the next sync would bring it back
            con.execute("INSERT OR REPLACE INTO deleted_playlists VALUES(?,?,?)", (row["yt_id"], row["name"], db.now_iso()))
        con.execute("DELETE FROM playlists WHERE id=?", (playlist_id,))
    return {"ok": True, "app": "groovemelt"}


@app.get("/api/playlists/{playlist_id}/export.{kind}")
def export_playlist(playlist_id: int, kind: str):
    with db.reading() as con:
        row = find_playlist(con, playlist_id)
        songs = [s for s in library.playlist_songs(con, row) if s["video_id"]]
    link = lambda s: f"https://music.youtube.com/watch?v={s['video_id']}"
    one_line = lambda text: re.sub(r"[\r\n]+", " ", text)
    if kind == "m3u":
        lines = ["#EXTM3U"]
        for s in songs:
            lines += [f"#EXTINF:{s['duration'] or -1},{one_line(s['artist'])} - {one_line(s['title'])}", link(s)]
        text, media = "\n".join(lines) + "\n", "audio/x-mpegurl"
    elif kind == "csv":
        out = io.StringIO()
        writer = csv.writer(out)
        writer.writerow(["Title", "Artist", "Album", "Rating", "Favorite", "Genre", "Plays", "URL"])
        # A leading = + - @ would run as a formula when the file is opened in Excel.
        safe = lambda text: f"'{text}" if text[:1] in "=+-@" and text else text
        for s in songs:
            writer.writerow([safe(s["title"]), safe(s["artist"]), safe(s["album"]), s["rating"] or "", s["favorite"], s["genre"], s["plays"], link(s)])
        text, media = "\ufeff" + out.getvalue(), "text/csv"
    else:
        raise HTTPException(404, "Choose m3u or csv.")
    name = re.sub(r"[^\w -]+", "", row["name"], flags=re.ASCII).strip() or "playlist"
    return Response(text, media_type=f"{media}; charset=utf-8", headers={"Content-Disposition": f'attachment; filename="{name}.{kind}"'})


# ---------- Metrolist ----------

def find_device(device_id):
    with db.reading() as con:
        row = con.execute("SELECT * FROM devices WHERE id=?", (device_id,)).fetchone()
    if not row:
        raise HTTPException(404, "That device is gone.")
    return dict(row)


def clean_url(text):
    text = str(text or "").strip().rstrip("/")
    if "://" not in text:
        text = f"http://{text}"
    parts = urlsplit(text)
    try:
        port = parts.port
    except ValueError:
        port = None
        parts = None
    if not parts or parts.scheme not in ("http", "https") or not parts.hostname:
        raise HTTPException(400, "Enter the device's address, like 192.168.1.50.")
    host = f"[{parts.hostname}]" if ":" in parts.hostname else parts.hostname
    return f"{parts.scheme}://{host}:{port or (443 if parts.scheme == 'https' else 8765)}"


@app.post("/api/devices")
def add_device(body: dict = Body(...)):
    name = str(body.get("name") or "").strip()[:40]
    token = str(body.get("token") or "").strip()
    if not name or not token:
        raise HTTPException(400, "Enter a name, address and token.")
    device = {"name": name, "url": clean_url(body.get("url")), "token": token}
    metrolist.call(device, "now_playing", timeout=8)  # only save a device that works
    with db.writing() as con:
        there = con.execute("SELECT id FROM devices WHERE url=?", (device["url"],)).fetchone()
        if there:  # the same Metrolist again, so this is a new token for it rather than a second device
            con.execute("UPDATE devices SET name=?, token=? WHERE id=?", (name, token, there["id"]))
            return {"id": there["id"]}
        new = con.execute("INSERT INTO devices(name, url, token) VALUES(?,?,?)", (name, device["url"], token)).lastrowid
    return {"id": new}


@app.patch("/api/devices/{device_id}")
def change_device(device_id: int, body: dict = Body(...)):
    find_device(device_id)
    with db.writing() as con:
        if "log_plays" in body:
            con.execute("UPDATE devices SET log_plays=? WHERE id=?", (int(bool(body["log_plays"])), device_id))
        if body.get("url"):
            con.execute("UPDATE devices SET url=? WHERE id=?", (clean_url(body["url"]), device_id))
    return {"ok": True, "app": "groovemelt"}


@app.delete("/api/devices/{device_id}")
def delete_device(device_id: int):
    with db.writing() as con:
        con.execute("DELETE FROM devices WHERE id=?", (device_id,))
    return {"ok": True, "app": "groovemelt"}


@app.get("/api/devices/{device_id}/now")
def now_playing(device_id: int):
    device = find_device(device_id)
    try:
        return with_library_song(metrolist.call(device, "now_playing", timeout=6))
    except metrolist.DeviceProblem as problem:  # a closed player is an ordinary answer here, not a failure
        return {"error": str(problem), "library_song": None}


def with_library_song(state):
    """Attaches our entry for the current song, so it can be rated from the player bar."""
    video = (state.get("song") or {}).get("video_id")
    state["library_song"] = None
    if video:
        with db.reading() as con:
            row = con.execute("SELECT song_id FROM videos WHERE video_id=?", (video,)).fetchone()
            state["library_song"] = library.get_song(con, row["song_id"]) if row else None
    return state


@app.post("/api/devices/{device_id}/adopt")
def adopt_current(device_id: int):
    """Adds the song that's playing to the library, for rating something new."""
    song = (metrolist.call(find_device(device_id), "now_playing", timeout=6).get("song")) or {}
    if not song.get("video_id"):
        raise HTTPException(400, "Nothing is playing.")
    with db.writing() as con:
        song_id = db.upsert_song(
            con, title=song.get("title") or "Unknown", artists=db.split_artists(con, song.get("artists") or ""),
            video_id=song["video_id"], album=song.get("album") or "", duration=song.get("duration_seconds"), rank=3,
            upload=not song.get("album"),
        )
        if not song_id:
            raise HTTPException(409, "You deleted this song. Put it back under Setup, Deleted.")
        return library.get_song(con, song_id)


@app.post("/api/devices/{device_id}/control")
def control(device_id: int, body: dict = Body(...)):
    if body.get("action") not in ("pause", "resume", "toggle", "next", "previous"):
        raise HTTPException(400, "Unknown action.")
    return with_library_song(metrolist.call(find_device(device_id), "playback_control", {"action": body["action"]}))


@app.post("/api/devices/{device_id}/seek")
def seek(device_id: int, body: dict = Body(...)):
    """Jumps within the song. Metrolist 14.2.1 can't yet, but its next version can."""
    at = max(0, min(int(float(body.get("position") or 0)), 86400))
    try:
        return with_library_song(metrolist.call(find_device(device_id), "set_playback", {"position_seconds": at}))
    except metrolist.NotOffered:
        return {"unsupported": True}


@app.post("/api/devices/{device_id}/play")
def play(device_id: int, body: dict = Body(...)):
    """Plays the given songs in order. Metrolist gets at most 500 at once so playback starts quickly."""
    device = find_device(device_id)
    ids = [int(i) for i in body.get("songs") or []][:500]
    with db.reading() as con:
        videos = [v for v in body.get("videos") or [] if re.fullmatch(r"[\w-]{11}", str(v))][:500]
        for song_id in ids:
            row = con.execute("SELECT video_id FROM songs WHERE id=?", (song_id,)).fetchone()
            if row and row["video_id"]:
                videos.append(row["video_id"])
    if not videos:
        raise HTTPException(400, "None of these songs has a YouTube Music version to play.")
    return metrolist.call(device, "play", {"video_ids": videos, "shuffle": bool(body.get("shuffle"))}, timeout=60)


@app.post("/api/devices/{device_id}/send/{playlist_id}")
def send_playlist(device_id: int, playlist_id: int, body: dict = Body(default={})):
    """Saves a playlist inside Metrolist. A repeat send adds what's new, since Metrolist's API can't remove songs."""
    device = find_device(device_id)
    with db.reading() as con:
        row = find_playlist(con, playlist_id)
        songs = [s for s in library.playlist_songs(con, row) if s["video_id"]]
        sent = con.execute(
            "SELECT remote_id FROM device_playlists WHERE device_id=? AND playlist_id=?", (device_id, playlist_id)
        ).fetchone()
    if not songs:
        raise HTTPException(400, "This playlist is empty.")
    track = lambda s: {"video_id": s["video_id"], "title": s["title"], "artist": s["artist"]}
    remote, there = None, set()
    if sent and not body.get("fresh"):
        try:
            current = metrolist.call(device, "get_playlist", {"playlist_id": sent["remote_id"]}, timeout=60)
            remote, there = sent["remote_id"], {s["video_id"] for s in current.get("songs", [])}
        except metrolist.DeviceProblem as problem:
            if "No playlist with ID" not in str(problem):
                raise  # it was deleted in Metrolist only if Metrolist says so
    if remote:
        new = [track(s) for s in songs if s["video_id"] not in there]
        extra = len(there - {s["video_id"] for s in songs})
        added = metrolist.call(device, "add_to_playlist", {"playlist_id": remote, "tracks": new}, 180)["added_songs"] if new else 0
    else:
        answer = metrolist.call(device, "create_playlist", {"name": row["name"], "tracks": [track(s) for s in songs]}, 180)
        remote, added, extra = answer["playlist"]["playlist_id"], answer["added_songs"], 0
    with db.writing() as con:
        con.execute(
            "INSERT INTO device_playlists VALUES(?,?,?,?) ON CONFLICT(device_id, playlist_id)"
            " DO UPDATE SET remote_id=excluded.remote_id, sent_at=excluded.sent_at",
            (device_id, playlist_id, remote, db.now_iso()),
        )
    return {"added": added, "extra": extra, "updated": bool(there)}


@app.get("/api/alternates")
def alternates(video_id: str, title: str, artist: str = ""):
    """Other uploads of a song that YouTube won't play outside its own site."""
    try:
        return {"videos": ytlive.alternates(video_id, title[:300], artist[:300])}
    except Exception as error:
        print(f"Looking for another upload of {title}: {error!r}", flush=True)
        return {"videos": []}


@app.post("/api/plays")
def played_here(body: dict = Body(...)):
    """Counts a song played in Groovemelt's own player. A song that's new to the library joins it."""
    if not re.fullmatch(r"[\w-]{11}", str(body.get("video_id"))):
        raise HTTPException(400, "That isn't a YouTube video.")
    number = lambda key: max(0, min(float(body.get(key) or 0), 86400))
    song_id = metrolist.log_play({
        "video_id": body["video_id"], "title": str(body.get("title") or "")[:300], "artists": str(body.get("artist") or "")[:300],
        "album": str(body.get("album") or "")[:300], "duration_seconds": round(number("duration")) or None,
    }, number("position"), "computer")
    with db.reading() as con:
        return {"song": library.get_song(con, song_id) if song_id else None}


# ---------- mixes ----------

@app.post("/api/mix")
def make_mix(body: dict = Body(...)):
    """Songs to follow the given one. See similar.py for how they're chosen."""
    song_id, size = int(body.get("song_id") or 0), max(5, min(int(body.get("size") or 40), 49))
    with db.reading() as con:
        seed = library.get_song(con, song_id)
        studied = con.execute("SELECT 1 FROM song_traits WHERE song_id=? AND studied_at<>''", (song_id,)).fetchone()
    if not seed:
        raise HTTPException(404, "That song is gone.")
    if not studied:  # get to know it now rather than waiting for its turn
        try:
            with deezer.client() as http:
                http.timeout = 6
                listen.study(http, song_id)
        except Exception as error:
            print(f"Couldn't study song {song_id} yet: {error!r}", flush=True)
    radio = ytlive.radio(seed["video_id"]) if seed["video_id"] else []
    with db.reading() as con:
        new_songs = bool(body.get("new_songs", discover.is_on(con)))  # with Music Discovery off, only your library plays
        queue = similar.build(con, song_id, size, radio, new_songs, body.get("dice"))
        for item in queue:
            if item["new"]:
                track = item.pop("track")
                item["song"] = {**track, "artist": ", ".join(track["artists"])}
            else:
                item["song"] = library.get_song(con, item["id"])
        return {
            "seed": library.get_song(con, song_id), "items": queue, "radio": bool(radio), "listening": listen.progress(con),
            "weights": {**similar.WEIGHTS, "together": similar.TOGETHER, "radio": similar.RADIO},
        }


@app.post("/api/mix/save")
def save_mix(body: dict = Body(...)):
    """Keeps a mix as a playlist. Songs new to the library are added to it."""
    name = str(body.get("name") or "").strip()[:120]
    if not name:
        raise HTTPException(400, "Give the playlist a name.")
    with db.writing() as con:
        playlist = con.execute(
            "INSERT INTO playlists(name, kind, created_at) VALUES(?,'manual',?)", (name, db.now_iso())
        ).lastrowid
        for position, item in enumerate((body.get("songs") or [])[:100]):
            song = item.get("id") or (re.fullmatch(r"[\w-]{11}", str(item.get("video_id"))) and db.upsert_song(
                con, title=str(item.get("title") or "Unknown")[:300], artists=[str(a)[:200] for a in item.get("artists") or []],
                video_id=item["video_id"], album=str(item.get("album") or "")[:300], duration=item.get("duration"),
                thumb=item.get("thumb") if str(item.get("thumb") or "").startswith("https://") else None, rank=3,
            ))
            if song:
                con.execute("INSERT OR IGNORE INTO playlist_songs SELECT ?, id, ? FROM songs WHERE id=?", (playlist, position, song))
    return {"id": playlist}


@app.get("/api/listening")
def listening():
    with db.reading() as con:
        return {**listen.progress(con), "problem": listener.problem if listener else None}


@app.patch("/api/listening")
def set_listening(body: dict = Body(...)):
    with db.writing() as con:
        db.set_setting(con, "listening", "1" if body.get("on") else "0")
    return {"ok": True, "app": "groovemelt"}


# ---------- discovery ----------

@app.get("/api/discovery")
def discovery():
    with db.reading() as con:
        return discover.state(con)


@app.patch("/api/discovery")
def set_discovery(body: dict = Body(...)):
    with db.writing() as con:
        db.set_setting(con, "discovery", "1" if body.get("on") else "0")
    return {"ok": True}


@app.post("/api/discovery/find")
def find_music():
    """Looks for new songs now rather than at the next daily turn."""
    try:
        return {"added": discover.find()}
    except discover.NothingFound as problem:
        raise HTTPException(502, str(problem))


# ---------- imports ----------

@app.get("/api/job")
def job():
    return jobs.state


def start_job(name, work):
    if not jobs.start(name, work):
        raise HTTPException(409, "Another import or sync is still running. Wait for it to finish.")
    return {"started": True}


@app.post("/api/import/takeout")
def import_takeout(file: UploadFile):
    db.DATA_DIR.mkdir(parents=True, exist_ok=True)
    handle = tempfile.NamedTemporaryFile(dir=db.DATA_DIR, prefix="upload-", delete=False)
    path = Path(handle.name)
    try:
        with handle:
            while chunk := file.file.read(1 << 20):
                handle.write(chunk)

        def work(progress):
            try:
                result = takeout.import_file(path, file.filename or "", progress)
            finally:
                path.unlink(missing_ok=True)
            try:
                result["genres"] = genres.fill(progress)
            except RuntimeError as problem:
                result["genre_problem"] = str(problem)
            return result

        return start_job("takeout", work)
    except BaseException:
        path.unlink(missing_ok=True)
        raise


@app.post("/api/youtube")
def connect_youtube(body: dict = Body(...)):
    session = ytlive.parse_session(str(body.get("session") or ""))
    try:
        ytlive.client(session).get_liked_songs(limit=1)
    except ytlive.SyncProblem:
        raise
    except Exception as error:
        print(f"YouTube Music check failed: {error!r}", flush=True)
        raise HTTPException(400, "YouTube Music didn't accept that session. Copy the request again while signed in.")
    with db.writing() as con:
        db.set_setting(con, "yt_session", session)
    jobs.start("sync", sync_job)
    return {"ok": True, "app": "groovemelt"}


@app.patch("/api/youtube")
def youtube_options(body: dict = Body(...)):
    with db.writing() as con:
        db.set_setting(con, "auto_sync", "1" if body.get("auto") else "0")
    return {"ok": True, "app": "groovemelt"}


@app.delete("/api/youtube")
def disconnect_youtube():
    with db.writing() as con:
        db.set_setting(con, "yt_session", None)
    return {"ok": True, "app": "groovemelt"}


@app.post("/api/sync")
def sync_now():
    return start_job("sync", sync_job)


@app.post("/api/genres")
def fill_genres():
    return start_job("genres", lambda progress: genres.fill(progress, retry_empty=True))


@app.get("/api/stats")
def get_stats(start: date | None = None, end: date | None = None):
    if start and end and start > end:
        raise HTTPException(400, "The start date is after the end date.")
    with db.reading() as con:
        return library.stats(con, start and start.isoformat(), end and end.isoformat())


@app.get("/api/stats/timeline")
def get_timeline():
    with db.reading() as con:
        return {"days": library.timeline(con), "today": db.local_day(datetime.now(timezone.utc))}


@app.get("/api/backup")
def backup():
    """A copy of the database without the password, sign-ins, YouTube session or device tokens."""
    handle, name = tempfile.mkstemp(dir=db.DATA_DIR, prefix="backup-", suffix=".db")
    os.close(handle)
    copy = sqlite3.connect(name)
    with db.reading() as con:
        con.backup(copy)
    copy.executescript(
        "PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; DELETE FROM sessions;"
        "DELETE FROM settings WHERE key IN ('password','yt_session'); UPDATE devices SET token=''; VACUUM;"
    )
    copy.close()
    stamp = datetime.now(db.LOCAL_TZ).strftime("%Y-%m-%d")
    return FileResponse(name, filename=f"groovemelt-backup-{stamp}.db", background=BackgroundTask(os.unlink, name))


app.mount("/", StaticFiles(directory=STATIC, html=True), name="static")
