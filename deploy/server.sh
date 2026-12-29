#!/usr/bin/env bash
# Runs on the server. deploy.ps1 starts it, so there's no need to run it by hand.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v docker >/dev/null; then
  echo "Installing Docker"
  sudo apt-get update -q
  sudo apt-get install -yq curl ca-certificates
  curl -fsSL https://get.docker.com | sudo sh
fi

mkdir -p data
if [ -f groovemelt.db ] && [ ! -f data/groovemelt.db ]; then
  sudo mv groovemelt.db* data/
  echo "Moved your library over"
fi
sudo chown -R 1000:1000 data # the account the app runs as

if ! grep -qs '^TUNNEL_TOKEN=.' .env; then
  echo
  echo "To use Groovemelt away from home, paste your Cloudflare Tunnel token (or the whole command that contains it)."
  echo "It won't show on screen. To set this up another time, just press Enter."
  read -rsp "Token: " answer || true
  echo
  token=$(grep -oE 'eyJ[A-Za-z0-9+/=_-]{40,}' <<<"$answer" | head -n1 || true)
  if [ -n "$token" ]; then
    (umask 077; printf 'COMPOSE_PROFILES=tunnel\nTUNNEL_TOKEN=%s\n' "$token" > .env)
    echo "Token saved"
  elif [ -n "$answer" ]; then
    echo "That doesn't look like a tunnel token, so it was skipped. Run the deploy again to retry."
  fi
fi

echo "Building and starting"
if ! sudo docker compose up -d --build --remove-orphans --wait --wait-timeout 120; then
  sudo docker compose logs --tail 30
  exit 1
fi
echo
echo "Groovemelt is running. At home, open http://$(hostname -I | awk '{print $1}'):8090"
