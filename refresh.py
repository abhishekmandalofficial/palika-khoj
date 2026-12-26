"""Publish a fresh snapshot without dropping an unavailable municipality."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import json
import os
import re
import subprocess
import sys
from verify import hosts, read, root, valid_feed


def download(url):
    return subprocess.check_output([
        'curl', '--proto', '=https', '--proto-redir', '=https', '--fail',
        '--silent', '--show-error', '--location', '--max-redirs', '3',
        '--connect-timeout', '8', '--max-time', '24', '--max-filesize',
        '5000000', url
    ])


def restore(data):
    owner, project = os.environ['GITHUB_REPOSITORY'].split('/')
    url = f'https://{owner.lower()}.github.io/{project}/news.json'
    try:
        previous = json.loads(download(url))
        for key, entry in previous.items():
            if valid_feed(key, entry) and entry['time'] > data[key]['time']:
                data[key] = entry
    except Exception:
        print('No previous release available. Using the checked-in snapshot.')


topics = [
    'कृषि|खेती|बिरुवा|किसान|पशु|बीउ|बाली|कृषक|मौरी|माछा|स्याउ|बिउ|फलफूल|तरकारी|धानको|गहुँ|च्याउ|गाईभैंसी',
    'करार|दरखास्त|विज्ञापन|कर्मचारी|रिक्त|शिक्षक|भर्ना|पदपूर्ति|vacancy|उम्मेदवार',
    'बोलपत्र|खरिद|दररेट|tender|bids|ठेक्का|quotation|expression of interest',
    'बजेट|वार्षिक विकास|आय व्यय|खर्च फाटँवारी'
]


def parse(body, base):
    from bs4 import BeautifulSoup
    items = {}
    for link in BeautifulSoup(body.decode(), 'html.parser').select('a[href]'):
        path = link['href'].strip()
        if not re.match(r'^/(content/\d+/|np/notices/[^/]+)', path):
            continue
        title = ' '.join(link.get_text(' ', strip=True).split()).strip(' •')
        if len(title) > 400:
            continue
        date = re.search(r'([०-९]+ [\u0900-\u097f]+,? २०[०-९]{2})', title)
        if date:
            title = title[:date.start()].strip(' •')
        if len(title) < 6 or (path in items and not date):
            continue
        category = next((i for i, pattern in enumerate(topics) if re.search(pattern, title, re.I)), 4)
        items[path] = [title, base + path, category, date[1] if date else '']
    return {'time': datetime.now(timezone.utc).isoformat(), 'items': list(items.values())}


def fetch(key):
    base = 'https://' + hosts[key] + '.gov.np'
    try:
        entry = parse(download(base + '/'), base)
        if valid_feed(key, entry):
            return key, entry
    except Exception:
        pass
    print('Keeping previous data for', key)
    return key, None


if __name__ == '__main__':
    data = read('news')
    if '--restore' in sys.argv:
        restore(data)
    else:
        with ThreadPoolExecutor(max_workers=4) as pool:
            fresh = {key: entry for key, entry in pool.map(fetch, hosts) if entry}
        if not fresh:
            sys.exit('All municipal sites unavailable. Leaving the published version in place.')
        data.update(fresh)
        print(len(fresh), 'sources refreshed')
    (root / 'news.json').write_text(json.dumps(data, ensure_ascii=False))
