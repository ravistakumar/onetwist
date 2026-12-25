---
name: onetwist
description: Design a balloon animal, and work out how to twist it from long 260 balloons, with the order of the twists, the length of every bubble, and a card to print. Use when someone asks for balloon animals, balloon twisting or modelling steps, a balloon dog, sword, flower or hat, or party entertainment with long balloons.
license: MIT
---

# onetwist

You describe the finished figure as joints and bubbles in a JSON recipe. The onetwist program finds the order of the twists, checks that they hold and that the balloon is long enough, and makes a page with every step. Don't work out the steps yourself.

## Steps

1. Write the recipe to a file such as `balloon.json`, following the guide below.
2. Run `node <onetwist folder>/bin/onetwist.mjs make balloon.json --picture`. The onetwist folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With `--picture` it also saves a PNG of the finished balloon. Look at it if you can. Fix anything that looks wrong or unclear.
5. Give the user the HTML page. Tell them how far to pump, to use a pump and not their mouth, and that balloons and broken pieces are a choking hazard for children under 8. Say that nobody has twisted this one yet, and that real balloons differ.

## Recipe guide

onetwist turns a figure into steps for twisting it out of long balloons (size 260: 5 cm wide, 152 cm long). You describe the finished figure as joints and bubbles. onetwist finds the order of the twists, checks that they hold and that the balloon is long enough, and draws every step.

THE ONE BIG RULE
A balloon is one line from its knot to its tail. It has to run through every bubble exactly once, so at most two joints may have an odd number of bubble ends: where the balloon starts and where it ends. That means:
- Ears, legs, arms and wings are made of TWO bubbles, one out and one back ("head" to "ear tips", and "ear tips" to "head"), or of one bubble that starts and ends at the same joint (a loop).
- Only two parts can be single dead ends, usually the nose and the tail.

THE SPACE
Numbers are centimetres. x goes from left to right, y goes from front (negative) to back, z goes up. The figure looks towards negative y. If it stands on a table, the table is z = 0, and paws are at about z = 3.

THE RECIPE is one JSON object:
- "name": up to 40 characters. "line": one short funny caption, up to 120 characters.
- "balloons": a list of colors, one for each balloon, up to 6. Use one balloon if you can.
- "stands": true if it should stand on a table. Leave it out for things to hold.
- "joints": the places where the balloon is twisted, and the two ends. Each has a name and a rough position [x, y, z]. Up to 40.
- "bubbles": the parts between the twists, up to 40. List them in the order in which the balloon runs.
- "face": up to 16 things to draw with a marker pen.
- "view": optional, the direction to look from, such as [-0.4, -1, 0.2] for the front.

EACH BUBBLE: { "name", "from": joint, "to": joint, "cm": length }
- The distance between its joints should be about its length. onetwist finds the exact shape.
- 4 to 15 cm is easy to twist. A bubble is 5 cm thick, so a 4 cm bubble is a ball and a 12 cm one is a sausage. Never shorter than 2.
- An ear twist is a bubble of 3 to 6 cm from a joint to the same joint. It makes a small round ear, eye, nose or cheek. A loop from 12 cm up makes a petal, a leaf, a wing or a snail shell. Both need "middle": [x, y, z], a point on the side where they stick out. "turn": 90 turns a loop about that direction.
- Name pairs "left ..." and "right ...", and give them the same length.
- With more than one balloon, add "balloon": 1, 2 and so on to each bubble. Every balloon has to follow the big rule by itself and share a joint with the others.

WHAT HOLDS
- A twist in a straight line comes undone. Every joint needs a second visit of the balloon, or a corner of a closed loop. If a body needs a joint in the middle, put an ear twist there.

HOW LONG
- All bubbles of one balloon together: up to 110 cm with 6 bubbles, 92 cm with 10, 79 cm with 12, 60 cm with 14. More twists need more flat balloon at the end.

EACH MARK: { "draw": eye, wink, smile, nose, dot, ring; "on": the name of a bubble; "side": the direction it faces, such as [-1, -0.3, 0.8]; "along": 0 to 1, where along the bubble; "size": cm; "color" }
Two eyes turn almost any balloon into somebody. Big ears, a very long body or tiny legs are funnier than lots of details.

## Example

```json
{
  "name": "Dog with big plans",
  "line": "Mostly about the sofa.",
  "balloons": ["#e8173a"],
  "stands": true,
  "joints": {
    "nose tip": [0, -17, 19],
    "head": [0, -11, 20],
    "ear tips": [0, -8, 28],
    "shoulders": [0, -6, 14],
    "front paws": [0, -8, 3],
    "hips": [0, 7, 14],
    "back paws": [0, 9, 3],
    "tail tip": [0, 14, 23]
  },
  "bubbles": [
    { "name": "nose", "from": "nose tip", "to": "head", "cm": 6 },
    { "name": "left ear", "from": "head", "to": "ear tips", "cm": 8 },
    { "name": "right ear", "from": "ear tips", "to": "head", "cm": 8 },
    { "name": "neck", "from": "head", "to": "shoulders", "cm": 7 },
    { "name": "left front leg", "from": "shoulders", "to": "front paws", "cm": 10 },
    { "name": "right front leg", "from": "front paws", "to": "shoulders", "cm": 10 },
    { "name": "belly", "from": "shoulders", "to": "hips", "cm": 12 },
    { "name": "left back leg", "from": "hips", "to": "back paws", "cm": 10 },
    { "name": "right back leg", "from": "back paws", "to": "hips", "cm": 10 },
    { "name": "tail", "from": "hips", "to": "tail tip", "cm": 11 }
  ],
  "face": [
    { "draw": "eye", "on": "nose", "along": 0.62, "side": [-1, -0.25, 0.8], "size": 1 },
    { "draw": "eye", "on": "nose", "along": 0.62, "side": [1, -0.25, 0.8], "size": 1 },
    { "draw": "nose", "on": "nose", "along": 0.1, "side": [0, -0.6, 1], "size": 1.4 }
  ]
}
```
