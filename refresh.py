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
        '--connect-timeout', '8', '--max-time', '12', '--max-filesize',
        '5000000', url
    ])


def restore(data):
    owner, project = os.environ['GITHUB_REPOSITORY'].split('/')
    url = f'https://{owner.lower()}.github.io/{project}/news.json'
    try:
        previous = json.loads(download(url))
        for key, entry in previous.items():
            if valid_feed(key, entry) and (key not in data or entry['time'] > data[key]['time']):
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
    doc = BeautifulSoup(body.decode(), 'html.parser')
    team = []
    for card in doc.select('.mofaga-team-card')[:7]:
        path = card.get('href', '')
        title = card.select_one('.card-title')
        if not title or not re.fullmatch(r'/(?:elected-representatives|our-team)-detail/[0-9]+/', path):
            continue
        name = ' '.join(title.stripped_strings)
        if not name or re.search('[0-9०-९@]', name) or len(name) > 72:
            continue
        for text in card.select('p.card-text'):
            role = ' '.join(text.stripped_strings)
            if re.fullmatch(r'(?:नगर|गाउँपालिका|गा.पा.)? *(?:उप[ -]*)?(?:प्रमुख|अध्यक्ष)|(?:नि. ?)?प्रमुख प्रशासक[िी]य अधिकृत|सूचना अधिकारी', role):
                team.append([name, role, path])
                break
    for link in doc.select('a[href]'):
        path = link['href'].strip()
        if not re.match(r'^/(content/\d+/|np/notices/[^/]+)', path):
            continue
        title = ' '.join(link.get_text(' ', strip=True).split()).strip(' •')
        if len(title) > 400:
            continue
        date = re.search(r'(?<![०-९])([०-९]{1,2} (?:बैशाख|वैशाख|जेठ|असार|साउन|श्रावण|भदौ|भाद्र|असोज|आश्विन|कात्तिक|कार्तिक|मंसिर|पुष|पुस|पौष|माघ|फागुन|चैत|चैत्र),? २०[०-९]{2})', title)
        if date:
            title = title[:date.start()].strip(' •')
        if len(title) < 6 or (path in items and not date):
            continue
        category = next((i for i, pattern in enumerate(topics) if re.search(pattern, title, re.I)), 4)
        items[path] = [title, base + path, category, date[1] if date else '']
    from office import office
    return {'office': office(doc, base.split('/')[2]), 'team': team, 'time': datetime.now(timezone.utc).isoformat(), 'items': list(items.values())}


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
    from market import update_market
    update_market(download, os.environ['GITHUB_REPOSITORY'] if '--restore' in sys.argv else None)
    data = read('news')
    if '--restore' in sys.argv:
        restore(data)
    else:
        with ThreadPoolExecutor(max_workers=16) as pool:
            fresh = {key: entry for key, entry in pool.map(fetch, hosts) if entry}
        if not fresh:
            sys.exit('All municipal sites unavailable. Leaving the published version in place.')
        data.update(fresh)
        print(len(fresh), 'sources refreshed')
    (root / 'news.json').write_text(json.dumps(data, ensure_ascii=False))
