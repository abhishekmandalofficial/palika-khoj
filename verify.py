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
    for asset in ['index.html', 'app.js', 'style.css', 'dawn.webp', 'night.webp', 'terrain.webp', 'anek.woff2',
                  'manrope.woff2', 'photos.txt', 'mark.svg', 'noise.svg', 'licenses.txt',
                  'spending.js', 'icons.json'] + [f'{i}.webp' for i in range(8)]:
        assert (root / asset).stat().st_size > 0, asset
    profiles = read('profiles')
    places = profiles['places']
    assert set(places) == {a['id'] for a in geo['m']}
    assert sum(a['wards'] for a in geo['m']) == 6743
    assert len(set(hosts.values())) == len(hosts)
    assert {a.get('feed', a['slug']) for a in geo['m'] if 'web' in a} == set(hosts)
    assert len(profiles['totals']) == 85
    for key, (_, pop, male, female, inst) in profiles['totals'].items():
        assert pop == male + female
        assert pop == inst + sum(v['census'][0][1] for k, v in places.items() if key == 'NP' or k.startswith(key))
    reports = []
    for a in geo['m']:
        key = a.get('feed', a['slug'])
        if key in hosts:
            assert a.get('web') == 'https://' + hosts[key] + '.gov.np/', a
        x = places[a['id']]
        records = x['census']
        assert len(records) == a['wards'] + 1
        for r in records:
            assert len(r) == 15 and r[0] > 0 and r[1] == r[2]+r[3] == sum(r[9:12])
            assert 0 <= r[4] <= 100 and all(0 <= v <= r[0] for v in r[5:9])
            assert 0 <= r[13] <= r[12] <= r[1] and 0 <= r[14] <= r[12]
        for col in set(range(15)) - {4}:
            assert records[0][col] == sum(r[col] for r in records[1:]), (a['id'], col)
        assert len(x['officials']) == a['wards'] + 2
        for ne, en, votes, party in x['officials']:
            assert ne and (votes is None or votes >= 0) and profiles['parties'][party]
        for label, link in x.get('docs', []):
            assert label and link.startswith(a['web'] + 'content/')
        audit = x.get('audit')
        if not audit:
            continue
        assert audit['pdf'].startswith('https://oag.gov.np/')
        reports.append(audit['pdf'])
        if 'cash' in audit:
            start, income, spend, end, page, kind = audit['cash']
            assert abs(start+income-spend-end) <= max(10, income*0.00001)
        if 'sector' in audit:
            budget, spend, page, lines = audit['sector']
            for value, idx in ((budget, 2), (spend, 3)):
                assert abs(value-sum(r[idx] for r in lines)) <= max(10, value*0.00001)
        if 'capital' in audit:
            page, total, *quarters = audit['capital']
            assert len(quarters) == 4 and abs(sum(quarters)-total) <= max(10, total*0.00001)
    assert len(set(reports)) == len(reports)
    market = read('market')
    assert market['date'] and market['prices']
    for label, low, high, avg in market['prices']:
        assert label and 0 <= low <= avg <= high
    print(len(places), 'profiles, 6743 wards,', len(reports), 'audits,', len(market['prices']), 'prices')
    feed = read('news')
    assert set(feed) <= set(hosts) and len(feed) >= 500
    for key, group in feed.items():
        assert valid_feed(key, group), key
    print(len(feed), 'municipal feeds,', sum(len(x['items']) for x in feed.values()), 'links')
