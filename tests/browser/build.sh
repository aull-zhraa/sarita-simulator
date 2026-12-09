#!/bin/bash
# Build uji (esbuild) — hanya untuk pengujian di sandbox; build resmi tetap `npm run build` (Vite)
set -e
P=$(pwd)
W=/home/claude/test/www
rm -rf $W && mkdir -p $W
cd $P
/opt/npm-tools/node_modules/.bin/esbuild src/main.js --bundle --format=esm --outfile=$W/app.js --sourcemap=inline \
  --define:import.meta.env='{"BASE_URL":"./"}' --loader:.css=css --log-level=warning
python3 - <<'PY'
import re
h=open('$(pwd)/index.html',encoding='utf-8').read()
h=h.replace('./src/style.css','./app.css').replace('./src/main.js','./app.js')
open('/home/claude/test/www/index.html','w',encoding='utf-8').write(h)
PY
ln -s $P/public/models $W/models; ln -s $P/public/textures $W/textures
ls $W
