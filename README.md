# Lantern Drift

An original 2D space-exploration game built for the [make.fun "Make the best space exploration game" bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

You pilot the cutter *Cormorant* through a seventeen-system chart. Find the four Lost Lights, refuel and fit upgrades at stations, and reach the Lantern before the 120-day clock runs out.

[![best-space-exploration-game](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/mohere747-ui/makefun-lantern-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/mohere747-ui/makefun-lantern-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

## Play it

Open `game/index.html` in a desktop browser. It is plain static ES modules: no build step, no network request, no third-party library.

To serve it locally:

```
node serve.ts
```

Then open <http://localhost:8080>. The included `serve.ts` is a small Node standard-library static server for `game/`.

## Controls

| Action | Keys |
| --- | --- |
| Rotate | `←` `→` or `A` `D` |
| Thrust / reverse | `↑` / `W` and `↓` / `S` |
| Scan (hold) | `Space` |
| Survey / dock / confirm | `E` or `Enter` |
| Chart | `Tab` |
| Pause | `P` or `Esc` |
| Mute | `M` |

On the chart, click a system to select it, or use the arrow keys; `Enter` jumps to the selected system.

## The run

- **Seventeen systems, fifteen charted at launch.** Two hidden systems surface when a Lost Light's log gives you the chart entry. The Lantern sits at the centre and only answers with all four fragments.
- **Four Lost Lights**, each with a story and a mechanical effect: the cutter Petrel's bridge, the Cold Whisper's pulse, the Quiet Orchard's seed vault (+60 ore), and the Drowned Choir's resonance (jumps burn 15% less).
- **Three resources and a clock.** Fuel buys jumps, ore buys fuel and upgrades at stations, and the 120-day clock ticks with every jump and survey. The chart shows the cost of a planned route before you commit.
- **Stations** sell fuel and fit the Long Drive (jumps burn 25% less) and the Deep Scanner (survey yield +50%, faint signatures show).
- **Feel.** The cutter has visible thrust, drift and exhaust; the scan cone finds bodies and the survey fills in with particles; a discovery banner tells you what you found and what it changes.

## Structure

`game/src/` is one task per module: `config.js` (all tuning, names and systems), `galaxy.js` (distances, jump costs, light lookup), `world.js` (planetary bodies), `ship.js` (flight), `scan.js` (scan cone and surveys), `audio.js` (procedural WebAudio), `input.js`, `log.js`, `rng.js`, `game.js` (state, screens, jumps, surveys), `render/` (draw primitives, backdrop, flight view, chart, HUD), and `shots.js` (deterministic screenshot stages). `main.ts` copies `game/` and `screenshots/` and writes the dossier with the kit's `buildDossier`.

## License

MIT. See `LICENSE`.