# pyinstaller packaging/groovemelt.spec
from PyInstaller.utils.hooks import collect_data_files

root = SPECPATH + "/.."
a = Analysis(
    ["start.py"],
    pathex=[root],
    datas=[
        (root + "/groovemelt/static", "groovemelt/static"),
        (root + "/groovemelt/*.json", "groovemelt"),
        *collect_data_files("ytmusicapi"),
        *collect_data_files("tzdata"),
    ],
    hiddenimports=["_cffi_backend", "uvicorn.lifespan.on", "uvicorn.protocols.http.h11_impl", "uvicorn.loops.asyncio"],
    excludes=["tkinter", "matplotlib", "pytest"],
)
exe = EXE(PYZ(a.pure), a.scripts, exclude_binaries=True, name="Groovemelt", console=False, icon=root + "/packaging/icon.ico")
COLLECT(exe, a.binaries, a.datas, name="Groovemelt")
