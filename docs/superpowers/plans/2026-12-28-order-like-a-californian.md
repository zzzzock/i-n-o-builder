# Order like a Californian: plan

**Goal:** turn the builder into something an out-of-stater can use at the counter.
**Architecture:** all facts live in `data/menu.json`; `assets/js/app.js` stays dependency-free. Tests load it with Node's `vm`.
**Spec:** `docs/superpowers/specs/2026-12-28-order-like-a-californian-design.md`

## Data contract (`menu.json`)
- `states`: `[{code, name}]`; `combos`: `[{name, description, burger, burgerModifiers, fries, friesDoneness, friesAddOns, drink, shake}]`, all by item name.
- Item `states`: codes that sell it (absent = everywhere). `say`: full spoken phrase including article. `unofficial`: staff may not know the name.
- Burger `modifiers`: allow-list of modifier names (absent = all). Modifier `conflicts`: names it can't be combined with.
- No `price` anywhere.

## Tasks
- [x] 1. Tests, then data: combos resolve to real items, no conflicts inside a combo, sweet tea only TX/TN, no prices, no Roadkill.
- [x] 2. Tests, then logic: `isAvailable(item, stateCode)`, `allowsModifier(burger, mod)`, `conflictsWith(a, b)`, `generateVerbalOrder()`.
- [x] 3. UI: combo buttons, state picker, script placed where it is easy to find on a phone. Verify in a real browser.
- [x] 4. README with sources and disagreements.

## Review focus
- Switching state after choosing sweet tea must clear it.
- Turning on vegetarian after choosing a meat burger must clear burger and modifiers, and leave drink and shake alone.
- Choosing a combo over a half-built order must leave nothing behind.
- Switching burger must drop modifiers that no longer apply.
