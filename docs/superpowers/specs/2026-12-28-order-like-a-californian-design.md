# Order like a Californian: design (approved 2026-12-28)

**Intent:** a simple page to hand to a non-Californian so they can order at In-N-Out like a regular.

**Goals:** one-tap popular combos; correct, sourced menu data; state availability; a script staff will understand.
**Non-goals:** store finder, prices, accounts, frameworks or dependencies.
**Failure looks like:** sending someone to the counter with an order staff refuse or don't recognise.

## Approaches
- **Guided builder (picked):** combos, a state picker and corrected data on top of the existing builder.
- Data corrections only: smaller, but newcomers still face a wall of options.
- Store-by-store finder: goes stale, and the official locator already does it.

## Design
1. About six one-tap combos that fill in the builder and stay editable.
2. A state picker for the 10 states with stores. Sweet tea shows only in Texas and Tennessee. Replaces the California filter.
3. Items staff may not know by name carry a `say` phrase, used in the script instead of the name.
4. Add whole grilled onions, chopped chilies, extra toast, onion-wrapped Flying Dutchman, Lite Pink Lemonade. Remove Roadkill Fries; explain the do-it-yourself version.
5. Remove all prices.
6. Contradictory modifiers can't be combined, bunless items don't offer bun options, and the vegetarian filter keeps drinks and shakes.
7. README lists sources and open disagreements.

## Constraints
In-N-Out's own site blocked automated reads, so data rests on Wikipedia and food press.
