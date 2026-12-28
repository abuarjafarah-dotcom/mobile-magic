# Roadmap

- [x] Build the complete 10-round Math Bowling game using all uploaded assets.
- [x] Add Math Bowling inside the existing Math area without changing other activities.
- [x] Verify alternating turns, retry behavior, keyboard/touch bowling, final totals, and mobile layout.

- [x] Expand desktop activity layouts while preserving phone layouts.

- [x] Replace the long first screen with a compact game picker.
- [x] Keep category choices on a second screen with a clear return to all games.
- [x] Verify picker navigation and layout on phone and desktop.

- [x] Move Math Bowling answer pins and controls outside the lane.
- [x] Add Surah Al-Kahf under Juz 15 with Al-Nufais recitation.
- [x] Verify both updates on phone and desktop.

- [x] Arabic + Science content foundation (data only, no games yet)
- [x] Arabic Learning World (عالم العربية): home, map, 28 letter worlds, book world, tracing, stories
- [x] Convert supplied checkerboard art sheets to transparent PNGs and use vocabulary objects in letter worlds
- [x] Expand sparse letter vocabulary while leaving explanations and examples blank
- [x] Science: real object pictures, Yousef poses, Science map

- [x] Add a shared Arabic / English choice to Grade 1 Math and Science World.
- [x] Translate all Grade 1 Math lessons, questions, choices, and feedback.
- [x] Translate all Science worlds, labs, structured facts, controls, and speech.
- [x] Verify both languages on phone and desktop without changing saved progress.

- [x] Palestinian Kitchen: landing with six open recipes and ingredient cards
- [x] Kitchen environment + reusable kitchen object components (utensils, stove, water, spices, dough)
- [x] Recipe data: prep/cook/serve steps with action types and Arabic phrases for all six recipes
- [x] Add Surah Al-Mujadila (58) under Juz 28 with Al-Nufais recitation
- [x] Kitchen full flow: gather → steps (wash/cut/pour/stir/…) → serve → celebrate → vocabulary review
- [x] QA pass: Kitchen enter/exit, six recipes, transparency, other sections unaffected, phone/tablet

- [x] Al-Alaq memorize: word-by-word Listen highlight + voice My Turn (groups 3-6 no video)

- [x] Chess: full rules, local two-player, drag/tap, New Game/Reset/Undo, uploaded pieces & board
- [x] Chess polish: big centered board, lifted drag, smooth move/capture animation, quiet turn label
- [x] Chess Learn mode: Play/Learn choice, 6 piece lessons, Show Me on real board, Find-the-move challenges, gentle feedback
- [x] Chess Challenges: 5 open challenges on real engine, stars saved, replayable
- [x] Chess final polish: Hamad chess poses beside board, calm animations, soft sounds, full verification

- [x] Standardize non-Qur’an Arabic voice-over to match the Arabic learning game.
- [x] Verify Arabic voice wiring in Arabic, Science, Kitchen, and Geography; confirm Qur’an audio is unchanged.

- [x] Rebuild Palestinian Kitchen: new cooking engine + complete Maqluba (characters, drag, effects, AR/EN voice, mute/replay)
- [x] Extend kitchen engine to Musakhan, Manaqish, Molokhia, Malfouf with dish-specific actions

- [ ] Montessori Bead Garden L1: chain multiples (stages A–E, wooden picks/symbols, drag/snap, plant growth)
- [ ] Montessori Bead Garden L2: factor families (24 apples→groups, chain verify, ×/=/÷ equations, common multiples)
- [x] Montessori Bead Garden L3: division by sharing apples into groups, chain verify, wooden ÷/= equations, reverse relationship
- [x] Montessori Bead Garden L4: squares + cubes 2–10 (6–10 use layer stacking + exploded cube art)
- [ ] Montessori Bead Garden audit: drag/snap/reset, chain proportions & colors, equations reject wrong, browser test

- [x] Golden Bead Workshop: entry in Math, shared place-value engine + tests, Build a Number (target, puzzles, exchange/break, undo, drag/tap)
- [x] Golden Bead Workshop: Multiplication Lab, Division Workshop, Factor Garden, Fraction Workshop, Free Workspace, Discover / Figure it out / Master it modes, garden rewards
- [ ] Golden Bead Workshop: recorded Arabic voice clips for workshop lines (currently device voice via speak())
- [x] Noorani Qaida foundation: data model, per-child mastery + spaced review, 7 reusable activity engines, Unit 1 (single letters, 6 groups)
- [x] Noorani: Unit 1 checked against the PDF (order, rows, names, both ya forms)
- [ ] Noorani: record Qaida-style letter names (بَا not بَاء) into nooraniClips
- [x] Noorani Level 2: letters with harakat (Meet, Same letter/different sound, Listen & choose, Add the harakah, Read it, Harakah challenge)
- [x] Noorani Level 3: blending (Read together, order cards ×3, Read without audio, Find the correct reading)
- [ ] Noorani: recordings for syllables beyond ب ت م and for every Level 3 blend
- [x] Noorani Level 4: sukoon (meet, vowel-or-sukoon, spot, hear the difference, closed syllables, choose the ending, add the mark, listen→build, read + I read it, mixed review)
- [x] Noorani Level 5: tanween (meet, vowel vs tanween, identify, add the mark, exact form, sort, sound↔symbol, + sukoon mix, read units, Qaida lesson-6 words, mixed mastery)
- [ ] Noorani Levels 6–12 from the PDF, one level at a time (data only)

- [x] Engagement layer: redesign phases 1–5 (profiles, Today's path, non-reader nav, Star Shop, Teta host) merged onto the storybook home
- [x] Shared rewards (src/lib/rewards.ts): celebrate() round-end party + sparkle() "+⭐" bursts, stars owned by the home route; full stars 3 rounds/game/day, then 1
- [x] Hooked into Noorani, Kalam Yalla, Seek & Find, Harakat slot, Wudu & Salah, Building World
- [x] Star jar on home: 15 stars → free Star Shop surprise
- [x] Teta guide on home (greets once per visit with recorded lines, tap to hear more, points at Today); Teta cheers in every party; name praise ("Bravo ya Hamad")
- [x] Rewards in Science labs, every Kitchen dish, Golden Bead discoveries, Finish the Ayah, surah memorization, Math quiz answers

- [x] Ocean Explorers: 16 animals with sourced facts, 5 habitats, encyclopedia, 9 data-driven games, two levels, per-child progress
- [ ] Ocean Explorers: swim sheets for the 8 reef animals (still pictures sway until then)
- [ ] Ocean Explorers: painted open-ocean and estuary scenes (now adapted from the reef painting), food-chain pictures instead of emoji
- [ ] Ocean Explorers: recorded Arabic and English voice
