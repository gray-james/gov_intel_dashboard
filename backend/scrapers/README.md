# Backend Scrapers

This directory contains scripts for fetching raw data from government sources.

## Scripts

### `scrape_gazette.js`
Scrapes the [APS Jobs Gazette page](https://www.apsjobs.gov.au/s/all-gazette-issues) to find links to weekly PDF gazettes.
- **Output**: `data/cache/gazette_links.json`
- **Usage**: `npm run scrape:gazette`

### `download_weekly.js`
Reads the links found by `scrape_gazette.js` and downloads the PDF files.
- **Input**: `data/cache/gazette_links.json`
- **Output**: `data/raw/gazettes/*.pdf`
- **Usage**: `npm run download:weekly`

### `scrape_austender.js` (Planned)
Will scrape contract notices from AusTender.

## Usage

Always run scrapers from the project root using npm scripts to ensure paths are correct.
