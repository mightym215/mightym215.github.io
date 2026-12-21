# Proof

**Bread that fits around class.** [Try it](https://mightym215.github.io/proof/)

![A smiling ball of dough rising in a glass bowl under a night sky](cover.jpg)

Sourdough takes about a day and a half, but it only needs you for a few short stretches. The hard part is getting those stretches to land when you're not in class or asleep. Paint your week, say when you want to eat, and Proof works out the rest. Drag the timeline to watch your dough go through it.

## How the planner works

Each recipe is a chain of steps with a wait between them. Every wait has a comfortable range and a hard limit.

1. **Temperature sets the waits.** Fermentation speed follows a Q10 model (2.4 times faster for every 10°C), so a 65°F kitchen gets a very different plan from an 80°F one.
2. **Dynamic programming picks the times.** `best[step][slot]` is the lowest cost of starting a step at a given 15 minute slot, where cost is how far the waits stretch past comfortable. Slots where you're busy are off the table.
3. **It tries both proofs.** Counter and fridge are solved separately, and the easier one on the dough wins.
4. **It doesn't just say no.** If your time can't work, it searches forward for the next one that does.

The temperature model is a kitchen estimate, not lab data. Trust the dough over the clock.

## Tests

```
cd proof && node --test
```

- the solver matches brute force on 200 random small schedules
- 120 random weeks: no step ever lands in busy time, every wait stays in range, and the plan ends exactly when you asked
- impossible times come back with a suggestion that really works

## Files

| File | What's in it |
| --- | --- |
| `engine.js` | Recipes, fermentation model, planner, calendar export. No DOM. |
| `art.js` | The scene, drawn as SVG from the time of day and how far the dough has risen |
| `app.js` | The interface |

No framework, no build step, no dependencies. Your schedule stays in your browser.

I built this with Claude as my coding partner. Fonts are [Bagel Fat One](https://fonts.google.com/specimen/Bagel+Fat+One) and [Figtree](https://fonts.google.com/specimen/Figtree).
