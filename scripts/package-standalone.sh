#!/usr/bin/env bash
set -euo pipefail
test -f .next/standalone/server.js
mkdir -p release .next/standalone/.next
cp -a public .next/standalone/
cp -a .next/static .next/standalone/.next/
tar -czf release/treya-node-linux-x64.tar.gz -C .next/standalone .
