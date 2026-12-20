#!/usr/bin/env bash
# One-time: clone StykAnimate (GPL-3.0) at the pinned commit and build its headless CLI `styk` INSIDE Docker
# (third-party code never builds or runs on the host). Bookworm's glibc 2.36 makes the binary run in box.sh (nr-play).
#   -> ~/Documents/Learning/skill-reels/stykanimate/bin/styk
set -euo pipefail
R=~/Documents/Learning/skill-reels/stykanimate; COMMIT=6ae56bdb03cfd2a981b36877a77bf11fa457f7a1
mkdir -p "$R/bin" "$R/cargo-home" "$R/films"
if [ ! -d "$R/StykAnimate-App/.git" ]; then
  git clone https://github.com/filippocalippo/StykAnimate-App "$R/StykAnimate-App"
fi
git -C "$R/StykAnimate-App" fetch -q origin "$COMMIT" 2>/dev/null || true
git -C "$R/StykAnimate-App" checkout -q "$COMMIT"
docker run --rm --user "$(id -u):$(id -g)" -e CARGO_HOME=/w/cargo-home -e RUSTUP_TOOLCHAIN=1.99.1 -v "$R:/w" \
  -w /w/StykAnimate-App/engine rust:1.99.1-slim-bookworm \
  bash -c 'cargo build --release -p styk-cli && cp target/release/styk /w/bin/styk'
~/Documents/Learning/skill-reels/box.sh stykanimate bin/styk 2>&1 | head -1   # prints usage = works
