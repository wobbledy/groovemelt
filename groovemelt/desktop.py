"""Runs Groovemelt as a normal desktop app: starts it, opens it in the browser and sits in the system tray."""
import argparse
import json
import logging
import os
import socket
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

NAME = "Groovemelt"


def data_folder() -> Path:
    if os.environ.get("GROOVEMELT_DATA"):
        return Path(os.environ["GROOVEMELT_DATA"])
    if sys.platform == "win32":
        return Path(os.environ["LOCALAPPDATA"]) / NAME
    if sys.platform == "darwin":
        return Path.home() / "Library/Application Support" / NAME
    return Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share") / "groovemelt"


def running(port) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=2) as answer:
            return json.load(answer).get("app") == "groovemelt"
    except (OSError, ValueError, AttributeError):
        return False


def free_port(first=8090) -> int:
    for port in range(first, first + 50):
        with socket.socket() as test:
            try:
                test.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise SystemExit("No free port between 8090 and 8139.")


def main():
    options = argparse.ArgumentParser(prog="groovemelt")
    options.add_argument("--no-tray", action="store_true", help="run without the tray icon, until Ctrl+C")
    options.add_argument("--no-browser", action="store_true", help="don't open the browser")
    options = options.parse_args()

    folder = data_folder()
    folder.mkdir(parents=True, exist_ok=True)
    os.environ["GROOVEMELT_DATA"] = str(folder)
    if sys.stdout is None or sys.stderr is None:  # the windowed exe has no console to print to
        sys.stdout = sys.stderr = open(folder / "log.txt", "w", encoding="utf-8", buffering=1)

    remembered = folder / "port.txt"
    if remembered.exists() and running(remembered.read_text().strip()):  # already open, so just show it
        if not options.no_browser:
            webbrowser.open(f"http://localhost:{remembered.read_text().strip()}")
        return
    port = free_port()
    remembered.write_text(str(port))
    address = f"http://localhost:{port}"

    import uvicorn

    from groovemelt.main import app

    logging.basicConfig(level=logging.WARNING, stream=sys.stderr)
    server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port, log_config=None, http="h11", loop="asyncio"))
    worker = threading.Thread(target=server.run, name="server")
    worker.start()
    while worker.is_alive() and not server.started:
        time.sleep(0.05)
    if not server.started:
        raise SystemExit(f"{NAME} couldn't start. See {folder}.")
    print(f"{NAME} is running at {address}", flush=True)
    if not options.no_browser:
        webbrowser.open(address)

    try:
        if options.no_tray:
            while worker.is_alive():
                worker.join(0.5)
        else:
            tray(address, folder)
    except KeyboardInterrupt:
        pass
    server.should_exit = True
    worker.join(10)
    remembered.unlink(missing_ok=True)


def tray(address, folder):
    import pystray
    from PIL import Image

    menu = pystray.Menu(
        pystray.MenuItem(f"Open {NAME}", lambda: webbrowser.open(address), default=True),
        pystray.MenuItem("Open data folder", lambda: webbrowser.open(folder.as_uri())),
        pystray.MenuItem("Quit", lambda icon: icon.stop()),
    )
    pystray.Icon("groovemelt", Image.open(Path(__file__).parent / "static/icon-192.png"), NAME, menu).run()


if __name__ == "__main__":
    main()
