# January 2027: National Radon Action Month

| What | Where |
|---|---|
| Flyers, 8.5 x 11 | `flyers/`. PRESS has bleed and crop marks for a print shop. PROOF and PNG are for email and screens. |
| Extra flyers for any market (home buyers, agents, myths, know your number) | `flyers/back-pocket/`, built by `flyer-source/extra.js` |
| Social posts, one every other day from January 3 to 31, in feed and story sizes | `social/`, built by `flyer-source/social.js`. Captions are in `Radon_Social_Calendar_and_Captions.pdf`. |
| Email kit to send to a market | `Silverhouse-Radon-Month-Kit.md` |
| Flyer wording by market | `flyer-source/markets.json` |
| Email wording | `email-kit/email-template.txt` |

## Which markets

| Market | Local picture | Fit |
|---|---|---|
| Nashville | Core counties are EPA Zone 1 (highest). About 1 in 4 Tennessee homes tested through the state's program came back above the action level. | Strongest |
| Springfield | Greene County is Zone 2. Missouri reports 1 in 3 homes tested were above the action level. | Good |
| Raleigh | Elevated radon has been found in all 100 NC counties, but the Zone 1 counties are mostly in the mountains. | Good for awareness |
| Memphis | Shelby County is listed as Zone 3 (lowest), with about 6% of reported tests high. | Modest |
| Oklahoma City | Zone 3, with low averages. | Skip |

County zones and percentages came partly from third-party radon sites. Zones are only a guide: EPA says to test every home whatever its zone.

## Radon facts used

- The official name is National Radon **Action** Month.
- EPA estimates about 21,000 U.S. lung cancer deaths a year from radon. It is second to smoking overall and first among people who don't smoke. ([EPA](https://www.epa.gov/radon/health-risk-radon))
- About 1 in 15 U.S. homes has a high level. ([CDC](https://stacks.cdc.gov/view/cdc/123934/cdc_123934_DS1.pdf))
- EPA says fix the home at 4.0 pCi/L or higher, and consider it from 2.0 to 4.0. Short tests run at least 48 hours with the house closed up. ([EPA](https://www.epa.gov/system/files/documents/2024-11/2024-buying-a-new-home-how-to-protect-your-family-from-radon_0.pdf))
- State sources: [Tennessee](https://www.tn.gov/environment/stewardship/programs/radon.html), [North Carolina](https://www.ncdhhs.gov/english-radon-basic-factsheet/open), [Missouri](https://health.mo.gov/prevention/environmental-factors/radon)

## Rebuilding

- Flyers: edit `flyer-source/markets.json` (add a `phone` to print one), then in `flyer-source` run `npm install playwright qrcode` and `node build.js`.
- Kit: edit files in `email-kit`, then run `python email-kit/build_kit.py`.
