#!/usr/bin/env bash
# Puts the demo site together in dist-demo: the app's own files, with demo.js in place of the server.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf dist-demo
cp -r groovemelt/static dist-demo
rm dist-demo/sw.js
cp demo/demo.js demo/data.json dist-demo/
sed -i 's#<script type="module"#<script src="demo.js"></script>\n&#; s#</head>#<meta name="description" content="A demo of Groovemelt, a music app with a turntable you can scratch and visuals that melt.">\n<style>\#demo-note { position: fixed; z-index: 9; left: 16px; bottom: 112px; padding: 9px 16px; border-radius: 99px; background: \#f4bd42; color: \#1d1503; font: 680 14px Archivo, sans-serif; text-decoration: none; } body[data-page=now] \#demo-note { display: none; } @media (max-width: 760px) { \#demo-note { left: auto; right: 14px; bottom: auto; top: 14px; } body:not([data-page=home]) \#demo-note { display: none; } }</style>\n&#; s#<title>.*</title>#<title>Groovemelt demo</title>#' dist-demo/index.html
echo "Built dist-demo"
