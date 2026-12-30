# After the Palace: English and investigative visual direction

2026-12-30 · GPT Ella · private work for review.

## English version
- `en.html` is the English entry point; original `index.html` remains Brazilian Portuguese. Language links in both.
- English UI and narration are in `game.en.js` and `regras.en.js`. Numeric rules, decisions, identifiers and assets are shared in meaning and unchanged. A few narrative lines use less literal, less procedural English to sound natural.
- English and Portuguese saves are separate local games to avoid mixing language-specific diary entries. Existing Portuguese save is not removed or migrated. The English help states this.
- Current implementation duplicates rule/UI files because the site is static and has no bundler. Future work: extract a single rule engine, stable narrative-event IDs and explicit locale dictionaries without losing saved games. Until then any gameplay edit must be mirrored and parity-tested in both files.
- Test `node --test testes/*.test.js`: seven original tests and two English/parity tests pass using 500 identical seeded sessions. Initial English game rendering checked with simulated DOM. Real browser, keyboard/touch, layout, font coverage, live deployment and independent player QA are pending. Do not publish as verified.

## Visual proposal: an original investigative noir caseboard
Keep the fictional strategy loop and the uncertainty about the infiltrator. Design is not an adaptation of any existing game and is not yet implemented.
- A dim investigation desk: dark ink, warm paper, restrained red pencil marks and amber for the currently available action. No confusing ornamental labels.
- Center: city map as an annotated evidence board, distinct district shapes, clue icons, legend, active district, and current group location in an accessible contrast.
- Right: nightly report presented as a case file; important events, evidence and uncertainty differentiated without revealing the traitor. Probability stays visible.
- Team: dossier cards with name, role, condition and note count. Show evidence and contradictory signs in a readable case file on selection; no invented evidence or trust score that falsely claims certainty.
- Bottom: clear choices, supplies and visible consequences. Mobile: map, report, dossiers and actions in a single usable flow without tiny type.
- Typography: existing local fonts with legible report/body type, no external font dependency. Motion respects reduced motion. Distinct icon labels and keyboard focus.
- First-time player goal: understand what the game is about, the 1% baseline, that evidence is uncertain, and the next action in the first minute without reading a technical manual.

Next: director-visual / designer-ui prepare desktop + 390px mobile mockup in a design tool, James approves it, then implement and run jogador-leigo / QA-jogos. Keep game abstract and fictional; no real operational instructions. No public itch release or DLC in this task.
