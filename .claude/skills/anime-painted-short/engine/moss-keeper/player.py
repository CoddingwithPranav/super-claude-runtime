"""Wrap final/the-moss-keeper.mp4 in a single self-playing page, the same way the original was delivered:
the MP4 as base64 in <script type="text/plain" id="reel">, decoded to a blob URL on load. The player shell is player.html."""
import base64, pathlib
root = pathlib.Path(__file__).parent
shell = (root / 'player.html').read_text()
reel = base64.b64encode((root / 'final/the-moss-keeper.mp4').read_bytes()).decode()
poster = base64.b64encode((root / 'final/poster.jpg').read_bytes()).decode()
(root / 'final/index.html').write_text(shell.replace('__POSTER__', poster).replace('__REEL__', reel))
