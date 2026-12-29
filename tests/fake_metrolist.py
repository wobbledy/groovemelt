"""A stand-in for Metrolist's Remote API, following the behaviour of its v14.2.0 source."""
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

TOKEN = "test-token"


class FakeMetrolist:
    def __init__(self, catalog=None, port=0):
        self.catalog, self.playlists, self.queue, self.index = catalog or {}, {}, [], 0
        self.playing, self.position, self.calls = False, 0, []
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or "{}")
                if self.headers.get("Origin"):
                    return self.reply(403, {"error": "Origin not allowed"})
                if self.headers.get("Authorization") != f"Bearer {TOKEN}":
                    return self.reply(401, {"error": "Unauthorized"})
                name = self.path.rsplit("/", 1)[-1]
                outer.calls.append((name, body))
                operation = getattr(outer, f"op_{name}", None)
                if not operation:
                    return self.reply(404, {"error": "Unknown operation"})
                try:
                    self.reply(200, operation(body))
                except ValueError as error:
                    self.reply(400, {"error": str(error)})

            def reply(self, status, data):
                raw = json.dumps(data).encode()
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)

            def log_message(self, *args):
                pass

        self.server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_port}"
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def song(self, video):
        return {"video_id": video, "title": video, "artists": "Someone", "duration_seconds": 200, **self.catalog.get(video, {})}

    def op_now_playing(self, _):
        state = {"is_playing": self.playing, "position_seconds": self.position, "queue_length": len(self.queue), "queue_index": self.index}
        if self.queue:
            state["song"] = self.song(self.queue[self.index])
            state["duration_seconds"] = state["song"]["duration_seconds"]
        return state

    def op_play(self, body):
        if not body.get("video_ids"):
            raise ValueError("Pass playlist_id or video_ids.")
        self.queue, self.index, self.playing, self.position = body["video_ids"], 0, True, 0
        return {"queued_songs": len(self.queue)}

    def op_playback_control(self, body):
        action = body["action"]
        if action == "next":
            self.index = min(self.index + 1, len(self.queue) - 1)
        elif action == "previous":
            self.index = max(self.index - 1, 0)
        else:
            self.playing = {"pause": False, "resume": True, "toggle": not self.playing}[action]
        return self.op_now_playing({})

    def _playlist(self, body):
        if body["playlist_id"] not in self.playlists:
            raise ValueError(f"No playlist with ID {body['playlist_id']}. Use list_playlists to find one.")
        return self.playlists[body["playlist_id"]]

    def op_create_playlist(self, body):
        if not body.get("tracks"):
            raise ValueError("No tracks given. Pass tracks or text.")
        key = f"LP{len(self.playlists) + 1}"
        self.playlists[key] = [t["video_id"] for t in body["tracks"]]
        return {"playlist": {"playlist_id": key, "name": body["name"], "editable": True}, "added_songs": len(body["tracks"]), "unmatched_tracks": []}

    def op_get_playlist(self, body):
        return {"playlist": {"playlist_id": body["playlist_id"]}, "songs": [self.song(v) for v in self._playlist(body)]}

    def op_add_to_playlist(self, body):
        self._playlist(body).extend(t["video_id"] for t in body["tracks"])
        return {"playlist": {"playlist_id": body["playlist_id"]}, "added_songs": len(body["tracks"]), "unmatched_tracks": []}
