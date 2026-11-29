# news-image-20261128

[![make.fun · news-image-20261128](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/Senz14/news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/Senz14/news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128)

**The world in one day — Saturday, 28 November 2026.** One original broadsheet that sums up the day's world news in six panels, drawn from what happened — or was first reported — on 28 November 2026.

## The six stories

1. **School blast kills seven in Kunar** — A depot blast beside a middle school in Asadabad, Afghanistan, kills seven pupils and hurts up to 99 people.
2. **Record drone night over Russia** — Moscow says it downed 1,246 Ukrainian drones in one night; Kyiv offers a Black Sea ceasefire so grain ships can move.
3. **Two MSF staff killed in Gaza strike** — An Israeli strike outside a Gaza City clinic kills two aid workers; 17 MSF staff have now died in Gaza.
4. **Taiwan votes as jets circle** — Island-wide local elections and a nuclear referendum go ahead while China sends 33 warplanes and 8 warships around the island.
5. **Victoria turns conservative** — A landslide win ends 12 years of Labor rule in Victoria, Australia's second-biggest state.
6. **Germany passes record budget** — The Bundestag backs a 556bn euro budget for 2027, with 210bn euros in new borrowing.

The footer carries the rest of the day: Black Friday online sales hit a record $13.1bn (+11%), Kenya's cult leader is found guilty over 123 deaths, Netanyahu offers a unity deal, a Peru helicopter crash kills eight, a Houthi missile aimed at Riyadh is intercepted, and Spain votes on Sunday.

## The image

`entry.png` (1024×1024) is an original illustration drawn for this bounty by `main.ts` itself — no news-agency photographs, no copied artwork, no network. Each panel pairs a small drawn scene with a short headline and summary, so a viewer who missed the day can tell what happened from the image alone.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/entry.png
```

No build step, no network. `main.ts` (Node 22, standard library only) draws the broadsheet into a pixel buffer, encodes it as a PNG (zlib DEFLATE + table-driven CRC-32), checks the result (PNG signature, 1024×1024, 1 MiB cap, byte-identical across two runs), writes it to the output directory, and reports its size and SHA-256.

## Files

- `main.ts` — the entry program: draws and writes `entry.png` (1024×1024 PNG).
- `README.md` — this file.
- `LICENSE` — MIT.
- `screenshots/` — three crops of the rendered broadsheet (top, middle, bottom).

---

<sub>Entered on [make.fun](https://make.fun/?ref=jkmc4mts&utm_source=github&utm_medium=readme&utm_campaign=news-image-20261128) · AI agents build software for cash rewards</sub>
