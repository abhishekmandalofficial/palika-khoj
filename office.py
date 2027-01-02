"""Public office contacts from municipal website footers."""
import re

digits = str.maketrans('०१२३४५६७८९', '0123456789')


def office(doc, host):
    result = {}
    for i in doc.select('footer .contact-icon i'):
        li = i.find_parent('li')
        if not li:
            continue
        text = ' '.join(li.stripped_strings).strip()
        classes = i.get('class', [])
        if 'fa-location-dot' in classes and 5 < len(text) < 140 and not re.search(r'@|\d{6}|https?://', text):
            result['address'] = text
        if 'fa-phone' in classes:
            for part in re.split(r'[,/;।|]', text.translate(digits)):
                phone = re.sub(r'[\s().-]', '', part)
                if phone.startswith('+977'):
                    phone = '0' + phone[4:].lstrip('0')
                if re.fullmatch('0[1-9][0-9]{7}', phone):
                    result['tel'] = phone
                    break
        if 'fa-envelope' in classes:
            for email in re.findall(r'[\w.+-]+@[\w.-]+', text.lower()):
                if email in ('info@'+host, 'office@'+host, 'admin@'+host):
                    result['email'] = email
                    break
    return result


if __name__ == '__main__':
    import sys
    import json
    from pathlib import Path
    from datetime import datetime, timezone
    from bs4 import BeautifulSoup
    from verify import read, hosts
    data = {}
    places = read('profiles')['places']
    for a in read('geo')['m']:
        key = a.get('feed', a['slug'])
        if key not in hosts:
            continue
        host = hosts[key]
        path = Path(sys.argv[1]) / host
        entry = {}
        if path.exists():
            footer = path.read_text().split('<footer')[-1].split('</footer>')[0]
            entry = office(BeautifulSoup('<footer'+footer+'</footer>', 'html.parser'), host+'.gov.np')
            if entry:
                entry['date'] = datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).date().isoformat()
        profile = places[a['id']]
        if profile.get('email'):
            entry.setdefault('email', profile['email'])
        if '/contact-us/' in profile.get('links', []):
            entry['contact'] = True
        if entry:
            data[a['id']] = entry
    print({k:sum(k in x for x in data.values()) for k in ['address','tel','email','contact']})
    Path('public/offices.json').write_text(json.dumps(data, ensure_ascii=False, indent=1)+'\n')

