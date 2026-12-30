# After the Palace: English and investigative visual direction

2026-12-30 · English edition and investigative noir design implemented on `main` for James to review and play.

## English version
- `en.html` is the English entry point; original `index.html` remains Brazilian Portuguese. Language links in both.
- English UI and narration are in `game.en.js` and `regras.en.js`. Numeric rules, decisions, identifiers and assets are shared in meaning and unchanged. A few narrative lines use less literal, less procedural English to sound natural.
- English and Portuguese saves are separate local games to avoid mixing language-specific diary entries. Existing Portuguese save is not removed or migrated. The English help states this.
- Current implementation duplicates rule/UI files because the site is static and has no bundler. Future work: extract a single rule engine, stable narrative-event IDs and explicit locale dictionaries without losing saved games. Until then any gameplay edit must be mirrored and parity-tested in both files.
- Test `node --test testes/*.test.js`: seven original tests and two English/parity tests pass using 500 identical seeded sessions. Initial English game rendering checked with simulated DOM. Automated tests cover rules, PT/EN parity and the noir structure. Real-browser visual QA by James and independent player QA remain pending.

## Visual design: an original investigative noir caseboard
Implemented in `styles.css` plus mirrored presentation markup in `index.html`/`en.html` and `game.js`/`game.en.js`. Game rules, odds, saves and identifiers were not changed. The design is not an adaptation of any existing game.
- A dim investigation desk: dark ink, warm paper, restrained red pencil marks and amber for the currently available action. No confusing ornamental labels.
- Center: city map as an annotated evidence board, distinct district shapes, clue icons, legend, active district, and current group location in an accessible contrast.
- Right: nightly report presented as a case file; important events, evidence and uncertainty differentiated without revealing the traitor. Probability stays visible.
- Team: dossier cards with name, role, condition and note count. Show evidence and contradictory signs in a readable case file on selection; no invented evidence or trust score that falsely claims certainty.
- Bottom: clear choices, supplies and visible consequences. Mobile: map, report, dossiers and actions in a single usable flow without tiny type.
- Typography: existing local fonts with legible report/body type, no external font dependency. Motion respects reduced motion. Distinct icon labels and keyboard focus.
- First-time player goal: understand what the game is about, the 1% baseline, that evidence is uncertain, and the next action in the first minute without reading a technical manual.

How to see it: open the deployed site root for Portuguese or `/en.html` for English (see README). Next: James reviews desktop and mobile in a real browser; adjust contrast/spacing from his feedback before any public release announcement. Keep the game abstract and fictional; no real operational instructions. No itch release or DLC in this task.
