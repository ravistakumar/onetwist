# onetwist

**Stretch a balloon animal or ask any AI for one, and get the twists in order.**

**[Open onetwist](https://ravistakumar.github.io/onetwist/)** on your phone or computer. Nothing to install, no account.

[![Someone types an idea into onetwist, copies it for their AI, and the AI writes a small recipe. They paste the recipe back, and a long purple balloon twists itself into a rabbit. Then the printed sheet slides in.](docs/film.gif)](docs/film.mp4)

<sub>26 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chat is a mock-up, and its answer is [one of the examples](examples/rabbit.json).</sub>

You have a bag of long balloons, a pump and a party on Saturday. Say which animal you want. Your AI designs it. onetwist finds the order of the twists, works out how far to pump, and shows every step in 3D, one big button at a time.

A sausage dog that never ends. A snail that is running late. Your cat, but purple.

## Before you start

- **Choking hazard.** Children under 8 can choke or suffocate on balloons that are flat or broken. An adult should be there. Keep flat balloons away from children, and throw broken pieces away at once. This follows the [warning that US law puts on balloons](https://www.cpsc.gov/s3fs-public/5087.pdf).
- You need long balloons of size **260**, and a pump. Don't use your mouth. Glasses keep a bursting balloon out of your eyes.
- These balloons are latex. Ask about allergies first.
- **Nobody has twisted these figures yet.** A computer worked them out. Real balloons differ from bag to bag, so have a few spare ones.

## Make one

1. [Open onetwist](https://ravistakumar.github.io/onetwist/).
2. Press **Make your own**, pick a color and stretch the neck, legs, body and tail. Then press **Pump it up!** No AI needed.
3. Or say what it should be and press **ChatGPT**, **Claude** or **Gemini**. That copies your request and opens the chat. Paste it there and send it. The answer looks like code. That is right: copy all of it, come back and press **Paste the answer**. The balloon twists itself, so you can see how it goes.
4. Press **Show me how** and follow along, one **Twist it** at a time, or print the step card. The card has a paper ruler to measure the bubbles.

The whole app is one file, so you can also keep it: open [`onetwist.html`](onetwist.html) here on GitHub, press the download button, and open the saved file. It works offline.

Hands full? Press **Let it run**. It waits while you twist, and reads the steps aloud if your computer has an English voice.

onetwist itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into. Your wish and your last 12 balloons are kept in your own browser, and one button forgets them.

![A long red balloon twists itself into a dog, one bubble at a time, until somebody pokes it too hard](docs/demo.gif)

## How it works

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[onetwist<br/>finds the order of the twists]
    C -->|good| D[Follow the steps]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "onetwist": { "command": "node", "args": ["/path/to/onetwist/bin/onetwist.mjs", "mcp"] }
  }
}
```

Then say "work out a balloon giraffe". The AI gets a preview picture of the finished balloon, so it can look at its own design and improve it. The page lands in a `onetwist` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/onetwist/SKILL.md`](skills/onetwist/SKILL.md).

**Scripts:**

```bash
node bin/onetwist.mjs make examples/dog.json --picture
```

It writes the page and a preview picture. It exits with 0 when the figure can be twisted, and with 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

The AI describes the finished figure: the joints, and the bubbles between them, in centimetres. This is a complete one:

```json
{
  "name": "Sword for a very small knight",
  "line": "Undefeated. Mostly against curtains.",
  "balloons": ["#1f86e0"],
  "joints": {
    "pommel": [0, 0, 0],
    "guard": [0, 0, 10],
    "point": [0, 0, 62]
  },
  "bubbles": [
    { "name": "handle", "from": "pommel", "to": "guard", "cm": 10 },
    { "name": "left guard", "from": "guard", "to": "guard", "cm": 16, "middle": [-5, 0, 10.5] },
    { "name": "right guard", "from": "guard", "to": "guard", "cm": 16, "middle": [5, 0, 10.5] },
    { "name": "blade", "from": "guard", "to": "point", "cm": 52 }
  ],
  "view": [-0.35, -1, 0.15],
  "face": [

  ]
}
```

The full format is in the [guide the AI reads](skills/onetwist/SKILL.md), and there are eight figures to start from in [`examples`](examples).

</details>

## Good to know

- **Why is the order hard?** A balloon is one line from the knot to the tail, and it has to run through every bubble exactly once. That is the old puzzle of the bridges of Königsberg. It is why the legs of a balloon dog come in pairs: the balloon has to go down and come back. When one balloon can't do it, onetwist says which bubble to double, or how many balloons it takes. The maths is in [Computational Balloon Twisting](https://erikdemaine.org/papers/Balloons_CCCG2008/) by Erik Demaine, Martin Demaine and Vi Hart.
- **What does it check?** That the line exists. That every twist ends up locked, and which bubbles you have to hold until then. That all bubbles fit in one balloon, with enough flat end left to take the air. That bubbles aren't too short, that left matches right, and that a figure that should stand has its weight above its feet.
- **What doesn't it check?** Whether your hands can reach. Whether a crowded twist bursts. Whether a long balloon fits through a gap that is already closed. How much your brand of rubber stretches. The length of balloon that a twist uses up, the thickness of short bubbles and the smallest sizes are estimates, and [`size.js`](src/core/size.js) says so for each one.
- **Can it use a photo?** No. But your chatbot may be able to look at one and write the recipe.

## Licence

[MIT](LICENSE). The figures you make are yours.
