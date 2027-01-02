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

## Nationwide profiles

The [data explorer](https://abhishekmandalofficial.github.io/palika-khoj/#data) filters and exports one measure at a time. [Compare places](https://abhishekmandalofficial.github.io/palika-khoj/#compare) links directly to each profile. Ward links follow the pattern `#local/P2.D02.L01/25`. Use a profile’s CSV button to export all its wards. Run `node profiles-qa.cjs` with the same server as qa.cjs to check both languages, mobile layouts, exports and interactive filters.

- [National Statistics Office, Nepal, 2021 census](https://censusresults.nsonepal.gov.np/downloads/ward?type=data). The seven provincial spreadsheets per indicator cover 753 municipalities and 6,743 wards. Tables Indv01, Indv03, Hhld06, Hhld08, Hhld09, Hhld10, BroadAge_dependency and EmpAgriAndNonAgriculture are joined by local census codes or district and local names and verified against household and population totals. The first census row is the municipal total. Following rows correspond to ward numbers. Column order is documented by the CSV header in app.js. Literacy covers ages 5 and up. Employment counts use the census definitions. Agricultural and non-agricultural counts need not account for every employed person. These are historical records.
- [Election Commission Nepal](https://result.election.gov.np/LocalElectionResult2079.aspx), 2079 BS. Each profile has a link to its original result file. Officials are ordered as head, deputy, then ward chairs. Each entry holds Nepali name, English name, votes (null for uncontested seats) and party index. Municipal website staff listings are displayed separately with their check dates.
- [Office of the Auditor General Nepal](https://oag.gov.np/), FY 2081/82. Derived tables from [Kagaj by Swapnil Upadhyay Kharel and contributors](https://github.com/swapnil-up/kagaj/tree/main/datasets/oag-audit), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The website matches reports to the directory, links directly to individual source PDFs, filters the machine-extracted tables for arithmetic consistency and calculates percentages. Report 5575 is assigned to Sarawal following its PDF cover. The snapshot contains 721 reports, 711 balanced statements, 422 sector tables and 428 capital expenditure series. Cash flow and budget expenditure have different scopes. Never add them. Figures are in NPR and may include rounding and extraction errors. Consult the source PDFs before making decisions.
- Municipal websites from the [Kagaj govweb directory](https://github.com/swapnil-up/kagaj/tree/main/datasets/govweb) and municipal homepages. The list of hosts to check is larger than the list of sites with readable notices. The updater reads published headlines and public office names from supported municipal homepages. It excludes private contact details from staff listings. It keeps the last successful snapshot for sites that cannot be read. Vacancy-related headlines can include tests, transfers and results.
- [Kalimati Market Development Board](https://kalimatimarket.gov.np/) daily wholesale prices for Kathmandu, preserving units and the board’s published BS date. The notice schedule also checks for price changes. These figures do not represent prices in each municipality.

The NSO [population table](https://censusresults.nsonepal.gov.np/files/longform-dataset/Indv01_PopulationBySex.csv) reports 239,098 institutional residents in separate district records. National, provincial and district figures include them. Ward and municipal figures exclude that separate group. The full CSV archive is also available from the data explorer.

## Display and navigation

The homepage has separate AI-generated dawn and night illustrations. The first visit follows the device's preferred color scheme. The header toggle overrides that setting locally. The interface uses Anek Devanagari and Manrope. Saved municipalities and display preferences stay on the current browser.

Press `/` on the homepage to focus search. Use the up and down arrows to navigate matches, Enter to open one, or Escape to dismiss the list. The saved page shows recent notices from selected municipalities. The province map and the text directory provide alternative navigation routes.

For the browser checks, run `node theme-qa.cjs` alongside the other two QA scripts. It exercises color scheme defaults and persistence, filtering, keyboard navigation, saving, the mobile menu and language switching.

## Public profile

The site owner can [edit public/owner.json](https://github.com/abhishekmandalofficial/palika-khoj/edit/main/public/owner.json) using GitHub. Only repository writers can publish changes to main. Everything in this file and its history is public. Use empty strings to hide optional contact, biography or social fields. Social profile links must use HTTPS. Never store a password, access token or private phone number here. The Pages workflow validates the file before publication.

## Office contacts and service guides

The office directory uses public municipality website footers. To rebuild the baseline, run `python office.py /path/to/snapshots` with a directory of municipal HTML files named by the host prefix in hosts.json. The scheduled job also reads contacts during successful notice checks. The date is the snapshot date, not the date an office changed its contact. Only public office landlines and government email addresses are listed. Guide checklists are for common cases. Each guide links to its official source. The mountain and office illustrations are AI-generated.

To test the civic UI, set BASE_URL to a locally served copy of public/ and run `node civic-qa.cjs` with Playwright and Chromium installed.
