# Ziad vs Everybody

زياد ضد الجميع

Take a perfectly normal photo of Ziad. Cut him out, jack up his legs, chisel him a marble jaw, inflate his arms, dress him, light him. Then out-mog seven rivals before the ref calls Photoshop.

**Play: https://meowrocket6-sketch.github.io/ziad-vs-everybody/**

- **Booth:** five hands-on tools. Good edits add stats; sloppy ones add Sus. The Blender rubs the evidence out.
- **Wardrobe:** 40 items in five styles. Three or more of one style makes a set, and each crowd has a favourite.
- **Fights:** turn-based with timing. Read the rival's next move, answer with the same stat to counter it, fill the Hype bar, hit MOG.
- **Freestyle:** everything unlocked. Print and save posters.
- **Challenge links:** your whole build fits in the URL. Whoever opens it fights your Ziad.

## Develop

```sh
npm install
npm run dev      # game at /, art contact sheets at /dev/gallery.html?kind=outfit
npm test         # rules, rewards and share-link tests
npm run sim      # Monte-Carlo balance check across four skill levels
npm run build
```

Vanilla TypeScript, canvas 2D for the art, one WebGL pass for the print effects, WebAudio for every sound. No runtime dependencies beyond fonts. Pushing to `main` deploys to GitHub Pages.

| Path | What |
|---|---|
| `src/core/rig.ts` | The rubber-hose body, jaw, arms, aura and poses |
| `src/core/stage.ts`, `post.ts` | Camera, particles, comic words, printing-press shader |
| `src/game/rules.ts`, `data.ts` | All rules and numbers, no DOM |
| `src/game/fight.ts`, `minigames.ts` | Choreography, timing prompts, booth tools |
| `src/art/` | Rivals, clothes, props and sets, all drawn in code |
| `src/ui/` | Screens and the poster printer |

Ziad's face is used unretouched. Everything that makes him mog is drawn on top.
