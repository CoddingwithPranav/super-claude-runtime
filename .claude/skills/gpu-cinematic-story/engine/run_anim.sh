#!/usr/bin/env bash
cd "$(dirname "$0")"
../.venv/bin/python animate.py > anim.log 2>&1
echo "exit $?" >> anim.log
