#!/usr/bin/env bash
# riumu.net へ出す。DEPLOY_HOST=<ssh の名前> portal/deploy.sh [build.py の引数]
set -euo pipefail
cd "$(dirname "$0")/.."
# 手元の中身をそのまま出すので、作りかけを出さないように見る
for repo in . "${ANCHOR_PORTS_DIR:-../anchor-ports}"; do
  [[ $(git -C "$repo" branch --show-current) == main && -z $(git -C "$repo" status --porcelain) ]] || { echo "$repo が main でないか、未コミットの変更がある" >&2; exit 1; }
done
DIR=${DEPLOY_DIR:-/home/ubuntu/Web/riumu-root}
python3 portal/build.py "$@"
rsync -rt --delete-after portal/site/ "${DEPLOY_HOST:?}:$DIR/site/"
