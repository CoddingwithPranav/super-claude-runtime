#!/usr/bin/env bash
cd "$(dirname "$0")"
SEED=777 TAG=r TAKES=2 PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True HF_HUB_OFFLINE=1 ../.venv/bin/python gen_stills.py 9 14 18 23 24 > regen.log 2>&1
echo "exit $?" >> regen.log
