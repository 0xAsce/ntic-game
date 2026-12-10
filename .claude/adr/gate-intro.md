# University gate intro

## 001 — Start gameplay after passing the university gate

- **Date:** 2026-12-09
- **Status:** superseded 2026-12-09 by [campus-map.md](campus-map.md#001--bounded-campus-exploration)

### Context

The supplied university entrance image should become the player's opening scene. The player should walk into the world through the entrance before normal gameplay begins.

### Decision

- Build a lightweight 3D stone entrance from Three.js primitives, using the reference image's arch, sign, stone columns, and Algerian flag as visual cues.
- Spawn the player in front of the entrance, facing forward. A center-passage crossing starts the game.
- Keep combat, interaction initialization, and the game HUD inactive until the player crosses the gate. Start the chaser schedule from that crossing time; keep day/night lighting active so the intro scene is fully lit.
- Give the gate fixed Rapier colliders for its stone supports and lintel; leave the central passage open.

### Alternatives considered

- **Use the reference image as a flat billboard:** rejected because the player should walk through a 3D entrance.
- **Load a detailed university model:** rejected because no gate model is available and a hand-authored low-poly gate fits the existing asset approach.
- **Start gameplay immediately and show the gate only as decoration:** rejected because it would not create the requested start transition.

### Consequences

- The entrance is a stylized approximation rather than a photorealistic replica.
- The game HUD and chaser arrival schedule begin after the gate crossing; real-time lighting continues during the intro.
- The player must pass through the center opening; walking around the stone supports does not start gameplay.
