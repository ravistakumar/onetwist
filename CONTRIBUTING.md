# Contributing

Photos of twisted figures are the most welcome contribution, with a note on what was hard and which lengths you changed. New example figures come next.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/size.js` holds every number from the real world, and says where it comes from. Some are estimates. Better numbers, measured on real balloons, are very welcome.
- `src/core/path.js` finds the line through the figure, the fewest balloons, and when each twist holds. `src/core/figure.js` turns that into steps and checks.
- `src/core/shape.js` works out the 3D shape. `src/core/mesh.js` and `src/core/paint.js` draw it. `src/core/card.js` lays out the printed card.
- `src/core/recipe.js` reads what an AI wrote and explains mistakes. `src/core/prompt.js` is what every AI reads.
- `src/web` is the page. `npm run build` joins everything into `onetwist.html` and refreshes `skills/onetwist/SKILL.md`. Commit both.
- `npm test` runs all the checks.

If a step doesn't work with a real balloon, please open an issue with the recipe and the step.
