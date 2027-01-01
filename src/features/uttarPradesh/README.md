# Uttar Pradesh explorer

The Uttar Pradesh profile intentionally uses the existing Bihar section design and shared CSS. Its data is independent of Bihar. Panchayats start collapsed and the selected district is loaded only on demand; opened districts are cached for this page session.

## Data provenance

- State statistics: [UP NRI department district profiles](https://nri.up.gov.in/en/page/district-profiles), Census 2011.
- Panchayats: [Local Government Directory](https://lgdirectory.gov.in/), 8 December 2026 archived snapshot from [in-rolls/lgd](https://github.com/in-rolls/lgd/tree/main/data/release), filtered to state code 9. Each district has a separate static JSON file, grouped by block, containing [LGD code, English name, local name].
- Assembly: [18th Assembly member information](https://www.upvidhansabhaproceedings.gov.in/member-s-information) accessed 1 January 2027. Corrected missing/duplicate seat numbers and superseded names against the 2008 constituency numbering and 2022–25 by-election results. The eight reported vacant seats (Shikarpur, Fatehabad, Faridpur, Aonla, Nizamabad, Ghosi, Rasara, Duddhi) are marked vacant; parties reflect elected affiliation, not a live party register. See [Election Commission](https://results.eci.gov.in/), [Parliament's 2024 by-election record](https://eparlib.sansad.in/bitstream/123456789/2989491/1/JPI_September_2024.pdf), [December 2026 seat status](https://archive.nfprc.org/trackers/mlas/uttar-pradesh/) and [Aonla vacancy](https://timesofindia.indiatimes.com/city/bareilly/aonla-seat-falls-vacant-as-minister-quits-as-mla/articleshow/136462311.cms). District aliases reconcile historical names in the Assembly data with current LGD names.
- Chief Ministers and President's Rule: official Legislative Assembly chronology and separate President's Rule chronology; historical party/coalition references attached to timeline.
- Cuisine, people and destinations: card-level source and photo-credit links. Representative food images are explicitly identified. Images are external; the UI handles unavailable resources.

## Checks

`node --test tests/up-data.test.js tests/bihar-data.test.js` validates full directory coverage, unique seat/panchayat codes, data/card integrity, and timeline dates.
