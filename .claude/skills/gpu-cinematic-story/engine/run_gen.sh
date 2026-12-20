#!/usr/bin/env bash
cd "$(dirname "$0")"
TAKES=1 PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True HF_HUB_OFFLINE=1 ../.venv/bin/python gen_stills.py > gen.log 2>&1
echo "exit $?" >> gen.log
