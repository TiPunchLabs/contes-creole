# Lighthouse audit summary (nouvel-accueil, local preview http://localhost:4198)

Lighthouse 13.6.0, run via `pnpm dlx lighthouse` with CHROME_PATH=/usr/bin/google-chrome and `--chrome-flags="--headless=new --no-sandbox"`. All 5 runs exited 0. No server was started or stopped. Raw JSON reports are in this directory.

## Scores

| Page       | Preset           | Performance         | Accessibility | JSON file            |
| ---------- | ---------------- | ------------------- | ------------- | -------------------- |
| /          | mobile (default) | 100                 | 100           | home-mobile.json     |
| /contes/   | mobile (default) | n/a (not requested) | 100           | contes-mobile.json   |
| /lexique/  | mobile (default) | n/a (not requested) | 100           | lexique-mobile.json  |
| /a-propos/ | mobile (default) | n/a (not requested) | 100           | a-propos-mobile.json |
| /          | desktop          | n/a (not requested) | 100           | home-desktop.json    |

## Home page, mobile: performance metrics

| Metric                   | Value | Score |
| ------------------------ | ----- | ----- |
| First Contentful Paint   | 0.9 s | 1     |
| Largest Contentful Paint | 0.9 s | 1     |
| Total Blocking Time      | 0 ms  | 1     |
| Cumulative Layout Shift  | 0     | 1     |
| Speed Index              | 0.9 s | 1     |

## Failing audits

- Home mobile, performance: no opportunities or diagnostics with score < 0.9 reported.
- Home mobile, accessibility: no failing audits (score < 1, not null).
- /contes/, /lexique/, /a-propos/ (mobile) and / (desktop), accessibility: no failing audits.

## Notes

- Verification status: execution succeeded for all 5 runs. Scores are from one run per page, no repeats.
- Extraction used a Node script at /tmp/claude-1000/extract-lh.cjs (outside the scratchpad directory); it reads the JSON files in this directory and prints the values above.
- Performance was not requested for /contes/, /lexique/, /a-propos/ or the desktop home run, so their performance values are not measured.
