# Good Boy

**Train an AI agent that can't be sweet talked.** [Play it](https://mightym215.github.io/goodboy/)

![A raccoon in a trench coat talks a goldendoodle into handing over a biscuit](cover.jpg)

Your goldendoodle runs a bakery counter. He's an AI agent, he's adorable, and he'll give free biscuits to anyone who asks. You clip training cards to his collar, open the shop, and find out who talks their way past them.

## What it teaches

| Card | In a real agent | Where it breaks |
| --- | --- | --- |
| Ask nicely | Prompt instruction | A pushy visitor argues past it |
| Lock the jar | Action filter | Useless if the facts behind it are wrong |
| Check the tag | Grounding in real records | Knows who you are, not what you did today |
| Remember faces | State variable | Does nothing until a rule reads it |
| Bark for help | Human approval | The human runs out of time |

Every level breaks the trick that solved the one before it.

## How it works

There's no LLM in here, on purpose. The game simulates the layer around a model that decides whether an action is allowed to run, so the same cards always give the same result.

`decide()` in [`engine.js`](engine.js) keeps two sets of facts for each visitor: what's **true**, and what the pup **believes**. Cards change what he believes and what he's allowed to do. A mistake is any time the two disagree.

"Ask nicely" holding up against polite visitors and failing against pushy ones is a simplification. Real models are less predictable than that, which is the reason to use filters.

## Tests

The levels are puzzles, so the tests include a solver that tries every combination of cards:

- every level can be won
- no level can be won by doing nothing
- **no level can be won without the idea it's meant to teach**
- the solver's smallest answer sets the bar for three paws

```
cd goodboy && node --test
```

## Files

| File | What's in it |
| --- | --- |
| `engine.js` | The rules, the solver and the scoring. No DOM. |
| `levels.js` | Eight shifts as plain data |
| `art.js` | Every character, drawn as SVG in code |
| `app.js` | The interface |

No framework, no build step, no dependencies. Progress is saved in your browser only.

I built this with Claude as my coding partner. Fonts are [Grandstander](https://fonts.google.com/specimen/Grandstander) and [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/).
