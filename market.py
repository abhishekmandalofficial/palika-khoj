"""Kalimati Market Development Board, Kathmandu. Preserve publisher units and date."""
from datetime import datetime, timezone
from math import isfinite
import json
import re
from verify import root

URL = 'https://kalimatimarket.gov.np/'


def parse_market(body):
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(body.decode(), 'html.parser')
    title = soup.select_one('#commodityPricesDailyTable h5').get_text(strip=True)
    date = title.split('वि.सं.')[-1].strip()
    if not re.search(r'२०[०-९]{2}', date):
        raise ValueError('Missing price date')
    prices = []
    for tr in soup.select('#commodityDailyPrice tbody tr'):
        parts = [' '.join(td.get_text(' ', strip=True).split()) for td in tr.select('td')]
        if len(parts) != 4:
            continue
        try:
            lo, hi, avg = [float(re.sub('[^0-9०-९.]', '', v)) for v in parts[1:]]
        except ValueError:
            continue
        if 0 <= lo <= avg <= hi and isfinite(hi):
            prices.append([parts[0], lo, hi, avg])
    if len(prices) < 15:
        raise ValueError('Incomplete price table')
    return dict(date=date, prices=prices, time=datetime.now(timezone.utc).isoformat())


def update_market(download, repo=None):
    path = root / 'market.json'
    try:
        if repo:
            owner, project = repo.split('/')
            data = json.loads(download(f'https://{owner.lower()}.github.io/{project}/market.json'))
            if data['time'] <= json.loads(path.read_text())['time'] or not data['prices']:
                return
        else:
            data = parse_market(download(URL))
        path.write_text(json.dumps(data, ensure_ascii=False))
    except Exception as exc:
        print('Keeping previous Kalimati prices', exc)
