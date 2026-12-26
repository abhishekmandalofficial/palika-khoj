# पालिका खोज · Palika Khoj

[वेबसाइट खोल्नुहोस्](https://abhishekmandalofficial.github.io/palika-khoj/)

नेपालका ७५३ पालिका खोज्न, स्थानीय सूचना पढ्न र उपलब्ध बजेट तथा खर्च हेर्न मिल्ने स्वतन्त्र नागरिक परियोजना। यो सरकारी वेबसाइट होइन।

## What is available

- Search in Nepali or English, explore the map, save local governments on this device and follow original notice links.
- [Pokhara](https://abhishekmandalofficial.github.io/palika-khoj/#budget) has the FY 2083/84 budget, including 33 ward office totals and a CSV download. Ward 8’s published total exceeds the sum of its columns by NPR 1,000. The table preserves the original figures.
- [Panchadewal Binayak](https://abhishekmandalofficial.github.io/palika-khoj/#budget/spending) has first-quarter income, spending and selected expense categories.
- The local directory is nationwide. Financial records and municipal notices cover a subset. The map is a navigation aid. Check official sources for current boundaries, elected officials, jobs and deadlines.

## Hosting and updates

The public GitHub repository uses GitHub Pages with standard GitHub-hosted Actions runners. Pages publishes only the public directory. In **Settings → Pages**, use **GitHub Actions** as the source. Pushing to main deploys the included snapshot. To refresh notices manually, open **Actions → Palika Khoj Pages → Run workflow** on main.

A scheduled workflow checks the municipal sites in hosts.json every six hours at 00:23, 06:23, 12:23 and 18:23 UTC. GitHub may delay scheduled runs or disable them after 60 days without repository activity. If needed, re-enable the workflow in Actions. Failed sources keep their previous published entries when available, falling back to the included snapshot. The last successful check for each municipality appears on the Sources page. Dates on the original documents take precedence.

Budget, representative and boundary data are reviewed separately. Update public/app.js and public/wards.json for Pokhara, public/spending.js for Panchadewal Binayak, and public/geo.json for the directory. Preserve the original records and link to evidence. Do not put private information, credentials or unpublished documents in this public repository.

## Local development

Run the following in the project folder with Python 3.11 or newer.

    python verify.py
    python -m http.server 8000 --directory public

Open http://localhost:8000. To refresh local notices, install curl and run the following commands.

    python -m pip install -r requirements.txt
    python refresh.py
    python verify.py

To run qa.cjs, serve the public directory at http://127.0.0.1:3024/palika-khoj/ and use Node with Playwright and Chromium available at /usr/bin/chromium.

## Credits

See the [sources and credits](https://abhishekmandalofficial.github.io/palika-khoj/#sources) page and public/licenses.txt. Data and media retain their respective rights. Map boundaries from nepali-geo-pro-max 2.0.0 are simplified, with some historical names matched to directory entries. Terrain is derived from Mapzen Terrain Tiles. The Municipal Association of Nepal directory snapshot uses nepal-municipality-data 1.0.0.
