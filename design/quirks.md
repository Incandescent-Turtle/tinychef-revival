# Quirks

Odd things the original does, and whether the remake does them too.

We can't know what its developers meant, so "bug or intended?" is our best guess. By default we copy the original. We only fix a quirk when it punishes the player for something they can't see, or when copying it gains nothing (D46).

All of these are `[original]` behaviour. Section numbers are in `04-customers-staff.md`.

## Not copied

| Quirk | Bug or intended? | What we do instead |
|---|---|---|
| A customer who gives up but can't reach the door gives up again on every think, lowering popularity each time (§5.2) | Probably a bug: leaving is retried by running all of "give up" again | They give up once, then keep trying to leave |
| Idle waiters never stand in the last row or column, though people can walk there (§7.1) | Probably a small mistake in a comparison | They can stand on any free tile |
| A waiter who finds the food gone on arrival, with none on any other serving table, keeps checking for it and ignores dirty tables (§7) | Probably an oversight: a waiter choosing a job when there's no food skips to the next job | They drop the job and look for a new one |

## Copied: people

| # | Quirk | Bug or intended? | Notes |
|---|---|---|---|
| Q1 | A wait of X takes X+1 thinks | Probably a bug | The game's balance was tuned with it |
| Q2 | Patience only drops on whole seconds, and not while walking | Intended | |
| Q6 | A dirty table with a waiter assigned counts as clean, so the customer waits for food | Intended | |
| Q7 | A customer with no table can still eat and pay if one is put in front of them | Intended | |
| Q8 | Customers come in even when there are no free chairs, tables or food | Intended | It's how shortages lower popularity |
| Q9 | Customers on their way out still count towards the target | Unclear | |
| Q10 | At most one customer comes in per second | Intended | |
| Q11 | Customers ignore distance when choosing a seat | Unclear | |
| Q12 | Waiters choose the nearest job, mixing dirty and hungry tables and ignoring how long anyone has waited | Unclear | |
| Q13 | Waiters pick a random serving table, unless it's at least twice as far away as the nearest | Intended | The 2 is kept as data |
| Q15 | A failed path changes nothing, and is tried again on the next think | Intended | |
| Q18 | Popularity isn't rounded to a whole number | Intended | |
| Q20 | Several waiters can fetch food for the same customer. Only one delivers it: the rest find the customer claimed when they reach the serving table | Probably an oversight | Costs little: they're already by the food when they look for the next job |
| Q21 | People squeeze diagonally between furniture, but only when there's no other way | Intended: diagonal steps have a very high cost | |
| Q22 | An idle waiter with no free spot near any serving table heads for a random tile | Intended | |
| Q23 | A meal takes 16 thinks, not 15 | Probably a bug: rounding leaves a crumb after 15 | Like Q1, one more than the number in the data |

## Leftovers in the original's data and code

| # | Quirk | What we do |
|---|---|---|
| Q3 | `eatingTime` is never read | Read it |
| Q4 | `restaurantAIInterval` is never read | Read it, default 1.0 |
| Q14 | Lowering `waiterCount` removes the last waiter in the list, whatever they're doing | Remove an idle one first `[proposed]` |
| Q16 | A shortcut for walking in a straight line is never used | Leave it out |
| Q17 | An unknown recipe turns into a default one | Report it and skip it |
| Q19 | `popularityToPatronsPower` is never used | Keep it in the data, unused |
| Q24 | Waiters have cleaning pictures that are never used: they stand still while they clean | Show them `[proposed]` (D47) |
