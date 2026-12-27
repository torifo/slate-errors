#!/usr/bin/env bash
# riumu.net へ出す。DEPLOY_HOST=<ssh の名前> portal/deploy.sh [build.py の引数]
set -euo pipefail
cd "$(dirname "$0")/.."
DIR=${DEPLOY_DIR:-/home/ubuntu/Web/riumu-root}
python3 portal/build.py "$@"
rsync -rt --delete-after portal/site/ "${DEPLOY_HOST:?}:$DIR/site/"
