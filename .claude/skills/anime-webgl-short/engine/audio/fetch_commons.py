# python3 fetch_commons.py "File title" ... → downloads into lib/rec and appends licence/author to lib/rec/SOURCES.tsv
import json, sys, time, urllib.parse, urllib.request, re, os
UA = {'User-Agent': 'sky-whale-film/1.0 (personal short film; contact via commons)'}
out = os.path.join(os.path.dirname(__file__), 'lib', 'rec')
def get(url):
    for i in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        except Exception as e:
            time.sleep(3 + i * 4)
    raise RuntimeError(url)
for title in sys.argv[1:]:
    q = urllib.parse.urlencode({'action': 'query', 'titles': 'File:' + title, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'format': 'json'})
    page = list(json.loads(get('https://commons.wikimedia.org/w/api.php?' + q))['query']['pages'].values())[0]
    info = page['imageinfo'][0]; m = info['extmetadata']
    lic = m.get('LicenseShortName', {}).get('value', '?')
    who = re.sub('<[^>]+>', '', m.get('Artist', {}).get('value', '') or '').strip()[:120]
    name = re.sub(r'[^A-Za-z0-9._-]+', '_', title)
    open(os.path.join(out, name), 'wb').write(get(info['url'].split('?')[0]))
    with open(os.path.join(out, 'SOURCES.tsv'), 'a') as f: f.write(f"{name}\t{lic}\t{who}\t{info['descriptionurl']}\n")
    print(name, '|', lic, '|', who); time.sleep(1.5)
