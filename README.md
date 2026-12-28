# In-N-Out Order Builder

A small page to hand to someone from out of state so they can order at In-N-Out like a Californian. Tap a combo or build your own, then read the script at the counter.

## Features

- **One-tap combos**: each fills in the builder, so you can still change anything
- **"Say it like this" script**: if staff may not know an item's name, the script describes it instead
- **State picker**: shows items sold only in some states
- **Sensible options**: contradictory choices can't be combined, and bunless burgers don't offer bun options
- **Vegetarian filter**: meat-free burgers only

There are no prices, because they vary by state and go out of date.

## Running It

The app uses `fetch()` to load menu data, so it needs a local server:

```bash
python3 -m http.server
```

Then open `http://localhost:8000` in your browser.

Run the tests with `node --test tests/`.

## Menu Data (`data/menu.json`)

| Key | Description |
|---|---|
| `states` | States with at least one In-N-Out |
| `combos` | One-tap orders, referring to items by name. These are our picks, not an official list |
| `burgers`, `burgerModifiers` | Burgers, and the changes you can make to them |
| `fries`, `friesDoneness`, `friesAddOns` | Fries options |
| `drinks`, `shakes` | Drinks and shakes |

Optional item fields:

- `secret`: not on the menu board
- `unofficial`: staff may not know the name, so give it a `say` phrase
- `say`: the full spoken phrase, including "a" or "an"
- `states`: state codes that sell it (leave out if sold everywhere)
- `vegetarian`: burger without meat
- `noCheese` (burger) and `needsCheese` (modifier): hide cheese options on burgers without cheese
- `group`: heading a modifier is listed under
- `fountain`: self-serve, so the script says "a drink" and a tip says what to fill it with (`fill` for mixes)
- `modifiers`: the only modifiers this burger can take (leave out for all)
- `conflicts`: options this one can't be combined with

## Sources

Checked December 2026. In-N-Out's own site blocks automated reads, so its menu pages were **not** checked directly.

- [Wikipedia: In-N-Out Burger products](https://en.wikipedia.org/wiki/In-N-Out_Burger_products): core menu, drinks, sweet tea only in Texas and Tennessee
- [Chowhound, 2025](https://www.chowhound.com/1843603/best-worst-in-n-out-secret-menu/): what staff will and won't make, item contents
- [HackTheMenu](https://hackthemenu.com/in-n-out/secret-menu/): onion-wrapped Flying Dutchman, extra toast
- [HuffPost/Foodbeast](https://www.huffpost.com/entry/the-ultimate-guide-to-hac_b_8603874/amp): fries doneness, Arnold Palmer, Pup Patty
- [HackTheMenu: onions](https://hackthemenu.com/in-n-out/secret-menu/whole-grilled-onions/): onion styles can be mixed
- Self-serve fountains: first-hand knowledge, not from a published source
- [Tennessee and California menus compared, 2026](https://www.yahoo.com/lifestyle/articles/n-outs-tennessee-menu-different-191700746.html)
- [Locations by state, July 2026](https://usasymbol.com/rankings/food/in-n-out-locations-by-state)
- [KTLA](https://ktla.com/news/california/in-n-out-adds-new-drink-options-to-its-menus/): Cherry Coke and Lite Pink Lemonade added in 2023

Where sources disagree:

- **Roadkill Fries**: HuffPost treats it as an order; Chowhound says staff refuse. Left out as an item, with a do-it-yourself combo instead.
- **Biggest burger**: reported limits range from 4x4 to 4x6, so the app stops at 4x4.
- **Wish Burger**: a real combination, but staff may not know the name.
- **Medium-rare patties**: some sources say most stores will do it, others say none do any more. Left out.
- **Mustard instead of spread, no salt**: each found in only one fan guide.
