"""Check public assets and publisher URLs before releasing a snapshot."""
import json
from pathlib import Path
from urllib.parse import urlsplit

root = Path('public')
hosts = json.loads(Path('hosts.json').read_text())


def read(key):
    return json.loads((root / (key + '.json')).read_text())


def valid_feed(key, group):
    if key not in hosts or not group.get('items') or not group.get('time'):
        return False
    for label, url, category, date in group['items']:
        target = urlsplit(url)
        if not label or '\\' in url or target.scheme != 'https' or target.netloc != hosts[key] + '.gov.np':
            return False
        if category not in range(5) or not isinstance(date, str):
            return False
    return True


if __name__ == '__main__':
    geo = read('geo')
    assert [len(geo[k]) for k in 'pdm'] == [7, 77, 753]
    assert set(read('locals')) == {x['id'] for x in geo['m']}
    assert set(read('maps')) == {x['id'] for k in 'pd' for x in geo[k]}
    assert len(read('wards')) == 33
    for asset in ['index.html', 'app.js', 'style.css', 'terrain.webp', 'anek.woff2',
                  'manrope.woff2', 'photos.txt', 'mark.svg', 'noise.svg', 'licenses.txt',
                  'spending.js', 'icons.json'] + [f'{i}.webp' for i in range(8)]:
        assert (root / asset).stat().st_size > 0, asset
    feed = read('news')
    assert set(feed) == set(hosts)
    for key, group in feed.items():
        assert valid_feed(key, group), key
    print(len(feed), 'municipal feeds,', sum(len(x['items']) for x in feed.values()), 'links')
