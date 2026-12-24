#!/bin/bash
set -eu
umask 077
mkdir -p .studio
nohup node backend/server.mjs > .studio/server.log 2>&1 </dev/null &
