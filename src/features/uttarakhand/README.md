# Uttarakhand profile

UI mirrors the existing Bihar and Uttar Pradesh sections. The district explorer loads one public district JSON file on demand and supports English/Hindi names, LGD codes, block filtering, and pagination.

- **Gram panchayats:** Ministry of Panchayati Raj Local Government Directory snapshot (8 December 2026), archived at https://github.com/in-rolls/lgd/tree/main/data/release. Filtered on state code 5. 13 districts, 7,817 unique LGD codes; 95 named blocks. Gwani in Pauri Garhwal has no block in the source snapshot and is retained in the explicit “Block not recorded in LGD” group rather than omitted or assigned to a guessed block.
- **MLAs:** Official CM office legislator roster (https://cm.uk.gov.in/legislative/), accessed 1 January 2027. Constituencies grouped by district using the official delimitation ordering; by-election winners are reflected as published in the roster. Party affiliation is as listed by the office, not a real-time feed. 70 unique seats.
- **Census and statistics:** https://cm.uk.gov.in/district-population/ (2011 population) and CAG State Finances Audit Report 2023–24 (area and population density).
- **Government timeline:** Official former and current Chief Minister profiles, and the Journal of Parliamentary Information for the two court-related intervals of President’s Rule in 2016. Starts at statehood in 2000. Tenure dates may overlap on a transition day because the official dates are inclusive.
- **Cuisine:** FSSAI's *Eat Right India Thali*, Uttarakhand food section, and regional recipes linked on each card. Locality indicates a regional association, not an assertion of exclusive origin.
- **People & travel:** Each card has a source, image credit and image source. Cricketers' state connections distinguish birth, heritage and domestic team. External images can change; the UI includes original-source links and a graceful failure state.

Tests: `node --test tests/uk-data.test.js`.
