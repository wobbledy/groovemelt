# Groovemelt

![MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Build](https://github.com/wobbledy/groovemelt/actions/workflows/build.yml/badge.svg)

This application is designed to rate, organize and play the music you listen to on YouTube Music, with a turntable you can scratch and visuals that melt. It runs on your own computer, so your library stays with you.

![Now Playing](./docs/now-playing.png)

Try the demo: https://wobbledy.github.io/groovemelt/

## Table of Contents
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [Use it on your phone](#use-it-on-your-phone)
- [How it's built](#how-its-built)
- [Run it from the code](#run-it-from-the-code)
- [Credits](#credits)
- [License](#license)

## Features
- Import your full listening history from Google Takeout, and keep likes and playlists synced with YouTube Music
- Rate songs, tag them for different moods and build playlists that fill themselves
- Play a song and it keeps going with songs like it. It also shows you why it picked each one
- Turn on Music Discovery and it finds up to 10 new songs a day based on what you like
- Drag the record to scratch it
- 12 visualizers, including some classic Milkdrop ones
- Melting mode, where the covers sag and the pages drip off the screen
- Stats for any stretch of time
- Driving mode, with big buttons, a still record and a screen that stays on
- Control Metrolist on your Android phone from your computer

## Installation

### Windows
1. Download `GroovemeltSetup.exe` from the [latest release](https://github.com/wobbledy/groovemelt/releases/latest).
2. Run it. Windows might say it doesn't recognize the app since the installer isn't signed. Click **More info**, then **Run anyway**.
3. Groovemelt opens in your browser and puts an icon in the system tray. Right-click the icon to quit.

You don't need a server, Python or an admin password. Your library is saved in `%LOCALAPPDATA%\Groovemelt`, and it stays there if you uninstall.

### Mac and Linux
There's no installer for these yet, so [run it from the code](#run-it-from-the-code).

### Docker
```bash
git clone https://github.com/wobbledy/groovemelt.git
cd groovemelt
mkdir data && sudo chown 1000:1000 data
docker compose up -d --build
```
Then open http://localhost:8090. Set `TZ` in `compose.yaml` to your time zone.

## Usage
1. Create a password the first time it opens.
2. Go to **Setup** and import your music. Google Takeout brings in your whole history, and connecting YouTube Music keeps your likes and playlists current. The steps for both are on that page.
3. Pick a song on **Home**.

| Key | What it does |
|---|---|
| Space or K | Play and pause |
| J and L | Back and forward 10 seconds |
| N and B | Next and previous song |
| V | Next visualizer |
| Esc | Close Now Playing |

On first start it also looks up three playlists for you: Peak Time, Mellow Trip and Full Send Trip. Delete them if they're not your thing and they won't come back.

If most songs won't play, check the address bar. YouTube blocks a lot of songs when the address is a number like `192.168.1.60`, so use `localhost` or a real name.

![Home](./docs/home.png)

## Use it on your phone
The Windows app only opens on the computer it's installed on. It can still control [Metrolist](https://github.com/MetrolistGroup/Metrolist) on an Android phone on the same Wi-Fi. The steps are under **Setup**, then **Metrolist**.

To open Groovemelt itself on your phone, run it on something that's always on, like a home server:

1. From Windows, `.\deploy.ps1 you@your-server` copies it to an Ubuntu server and starts it with Docker. Run the same line again to update it.
2. Put it behind an https address. The deploy script can set up a Cloudflare Tunnel if you paste in a tunnel token. Add a login in front of it, like Cloudflare Access, since it's your personal library.
3. Open that address in Chrome on your phone and choose **Add to Home screen**, then **Install**.

On Android it plays through Metrolist when your server can reach your phone, which means the same Wi-Fi. Anywhere else, choose **Play it here** and Groovemelt plays the song itself for as long as it's on the screen.

## How it's built
- **Backend:** Python, FastAPI and SQLite
- **Frontend:** plain HTML, CSS and JavaScript with no build step
- **Visuals:** WebGL shaders, plus Butterchurn for the Milkdrop ones
- **Installer:** PyInstaller and Inno Setup, built by GitHub Actions

| What | Where |
|---|---|
| API routes | [groovemelt/main.py](groovemelt/main.py) |
| Database and song names | [groovemelt/db.py](groovemelt/db.py) |
| How it picks similar songs | [groovemelt/similar.py](groovemelt/similar.py) |
| YouTube Music sync | [groovemelt/ytlive.py](groovemelt/ytlive.py) |
| Pages | [groovemelt/static/app.js](groovemelt/static/app.js) |
| Now Playing and scratching | [groovemelt/static/stage.js](groovemelt/static/stage.js) |
| Visualizers | [groovemelt/static/visuals.js](groovemelt/static/visuals.js) |
| Playlists it comes with | [groovemelt/playlists.json](groovemelt/playlists.json) |
| Demo site | [demo](demo) |
| Desktop app and tray icon | [groovemelt/desktop.py](groovemelt/desktop.py) |

Song matching uses related artists, genre, sound and lyrics. The genres, related artists and 30-second clips come from Deezer and the lyrics come from LRCLIB. Only the measurements are saved.

## Run it from the code
You need Python 3.12 or newer.

```bash
git clone https://github.com/wobbledy/groovemelt.git
cd groovemelt
pip install -r requirements.txt
python -m groovemelt.desktop --no-tray
```

Run the tests:
```bash
pip install pytest
python -m pytest
```

Build the Windows app (the installer also needs [Inno Setup](https://jrsoftware.org/isinfo.php)):
```bash
pip install -r packaging/requirements.txt
pyinstaller --noconfirm packaging/groovemelt.spec
iscc packaging/installer.iss
```

Making a release with a tag like `v1.0.1` builds the installer and adds it to that release.

Feel free to fork it, change it and send a pull request.

![Stats](./docs/stats.png)

## Credits
- [ytmusicapi](https://github.com/sigma67/ytmusicapi) for YouTube Music
- [Butterchurn](https://github.com/jberg/butterchurn) and the Milkdrop preset authors
- [Metrolist](https://github.com/MetrolistGroup/Metrolist)
- [Deezer](https://developers.deezer.com) and [LRCLIB](https://lrclib.net)
- Archivo and Spicy Rice fonts

Not affiliated with YouTube, Google, Deezer or Metrolist.

## License
MIT. The fonts and Butterchurn have their own licenses, which are in [groovemelt/static](groovemelt/static).
