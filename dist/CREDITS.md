# No Reflection: credits

Made for the jam **The Light Blinks Twice** (hosted by SETSAN), 21 to 24 December 2026.

## People

- Concept, story, rules and direction: luongcongduy97

## Generative AI

This project was made with **Claude (Anthropic)**, a generative AI, working from the author's written design.

| Part | Who made it |
|---|---|
| Idea, story, twist, stage plan, two endings, safety rules | Author |
| Game code, shaders, physics, controls, camera | Claude |
| 3D models and surfaces (boats, lanterns, beacons, buoys, rocks, lighthouse, harbor town, people), written as code | Claude |
| Sound and music, synthesised live by code | Claude |
| In-game text and store page text | Claude, from the author's outline |
| Automated test runs | Claude |

No AI image generator, AI music generator or AI voice was used. The game contains no image or audio files.

## Reused general-purpose technology

- The first version of the sound engine (a limiter, looped noise, slow oscillators that move the filters) and the handling of a hidden tab followed ideas from the author's own earlier browser project, "Aquarium Simulator". The sounds and the mixer were written anew for version 1.3. No story, level, character, picture or sound from that project is used here. The water, the reflections and all shaders were written new for this jam.
- The way the models are put together (lofted hulls, swept and bevelled timbers, many parts merged into one mesh with wear and shade stored on the vertices, tileable surfaces computed by code) follows the modelling methods of the same "Aquarium Simulator". The kit and every model here were written new for this game; no model or texture was copied.

## Published methods used

The code for these was written new for this game; the ideas come from open research and talks.

- Trochoidal (Gerstner) swells: M. Finch, "Effective Water Simulation from Physical Models", GPU Gems, chapter 1.
- The simulated water around the boat, where every wavelength travels at its true speed: J. Tessendorf's work on interactive waves with a spectral solver.
- Turning waves too small to see into roughness: Bruneton, Neyret and Holzschuch, "Real-time Realistic Ocean Lighting and Seamless Transitions from Geometry to BRDF"; Olano and Baker, "LEAN Mapping".
- Glare in small steps: J. Jimenez, "Next Generation Post Processing in Call of Duty: Advanced Warfare", SIGGRAPH 2014.
- Water made of single air bubbles, each with its own size, pitch and place: M. Minnaert's formula for a ringing bubble; K. van den Doel, "Physically Based Models for Liquid Sounds".
- Creaking wood and rope, a surface that sticks and slips and makes the timber ring: the creaking door in A. Farnell, "Designing Sound".
- A different sound in each ear: R. S. Woodworth's delay around a round head; C. P. Brown and R. O. Duda, "A Structural Model for Binaural Sound Synthesis".
- What makes a sound pleasant up close (dark, soft, near, slowly repeating, little music): "Sensory determinants of the autonomous sensory meridian response (ASMR)", PeerJ 2017; "Sound Quality Factors Inducing the Autonomous Sensory Meridian Response", Audiology Research 2022; "Deep, soft, and dark sounds induce autonomous sensory meridian response", bioRxiv.

## Open source

| Name | Version | License | Source |
|---|---|---|---|
| three.js | 0.188.0 | MIT | https://github.com/mrdoob/three.js |
| Libre Caslon Text | via Fontsource | SIL Open Font License 1.1 | https://github.com/impallari/Libre-Caslon-Text |
| Cutive Mono | via Fontsource | SIL Open Font License 1.1 | https://github.com/googlefonts/cutivemono |

esbuild (MIT) was used to bundle the game. It is not part of the game itself.

Full license texts are in `THIRD_PARTY_LICENSES.txt`.
