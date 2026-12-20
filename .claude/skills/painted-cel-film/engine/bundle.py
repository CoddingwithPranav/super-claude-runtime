"""Z3 · write index.html for HyperFrames: the ES modules (paint, rig, film, pixel, stage) folded into one classic script,
each in its own function scope, and one static <image> per baked layer so the page's load event waits for every PNG."""
import re, subprocess, json
ORDER = ['paint', 'rig', 'pixel', 'film', 'stage']
def module(name):
    src = open(f'{name}.js').read(); pre = ''
    for m in re.finditer(r"^import \{([^}]*)\} from '\./(\w+)\.js';\n", src, re.M): pre += f"const {{{m.group(1)}}} = __{m.group(2)};\n"
    src = re.sub(r"^import .*\n", '', src, flags=re.M)
    names = re.findall(r"^export (?:const|let|function|class) (\w+)", src, re.M)
    names += [n for line in re.findall(r"^export const (.*)$", src, re.M) for n in re.findall(r"(?:^|,\s*)(\w+)\s*=", line)]
    for m in re.finditer(r"^export \{([^}]*)\};?", src, re.M): names += [x.strip() for x in m.group(1).split(',')]
    src = re.sub(r"^export \{[^}]*\};?\n?", '', src, flags=re.M); src = re.sub(r"^export ", '', src, flags=re.M)
    return f"const __{name} = (() => {{\n{pre}{src}\nreturn {{ {', '.join(dict.fromkeys(names))} }};\n}})();\n"
js = ''.join(module(n) for n in ORDER)
open('assets/z3.js', 'w').write(js)
markup = subprocess.run(['node', '--input-type=module', '-e', "import { layerMarkup } from './stage.js'; process.stdout.write(layerMarkup());"], capture_output=True, text=True, check=True).stdout
defs = subprocess.run(['node', '--input-type=module', '-e', "import { DEFS } from './paint.js'; process.stdout.write(DEFS);"], capture_output=True, text=True, check=True).stdout
html = open('index.tpl.html').read().replace('<!--LAYERS-->', markup).replace('<!--DEFS-->', defs)
open('index.html', 'w').write(html); print('index.html', len(html), 'assets/z3.js', len(js))
