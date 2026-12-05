# How a computer works

Interactive lessons that follow *Code* by Charles Petzold (2nd ed.), one chapter at a time. Plain HTML/CSS/JS, no build step.

- Live: https://skela4.github.io/how-computers-work/
- Local: `python3 -m http.server 8810` (systemd user unit `how-computers-work`, LAN :8810)
- `c01.*` = ch 1 (flashlights, Morse), `c02.*` = ch 2 (codes by length, Morse tree, powers of 2), `c03.*` = ch 3 (Braille, shift codes), `c04.*` = ch 4 (flashlight circuit, batteries, conductors, push/pipe/flow, switch)., `c05.*` = ch 5 (long-wire telegraph, common, earth ground, wire length)., `c06.*` = ch 6 (Boole, series = AND, parallel = OR, pet-shop circuit)., `c07.*` = ch 7 (electromagnet, sounder, relay, relay chain)., `c08.*` = ch 8 (gates one at a time: NOT, AND, OR doors, NAND/NOR, pick-the-gate jobs). `relay3d.*` = optional 3D relay (three.js 0.170 in `vendor/`), linked from ch 7 + ch 8. `watch.*` = standalone 3D mechanical watch (real gear train + escapement), one-screen layout. `common.js` = shared helpers (c02+). `l01.*` = extra switches → bits playground.
- Progress is saved in the browser (localStorage), per site address.
- Only short quotes from the book; the book text itself is not in this repo.
- Look: `DESIGN.md` (Spec Sheet tokens: warm grey, monospace, hairlines, lime signal; amber/yellow/blue only for electricity). Lint: `npx @google/design.md lint DESIGN.md`.
- Update: edit, bump the `?v=` on changed css/js links, `git commit && git push` → live in ~1 min.
