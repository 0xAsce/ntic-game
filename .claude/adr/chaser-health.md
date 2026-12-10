# Chasers and player health

- **Status:** superseded 2026-12-09 by [campus-map.md](campus-map.md#001--bounded-campus-exploration), which removes survival combat from the active game mode.

## 001 — Image-inspired chasers and player-owned health

- **Date:** 2026-12-09
- **Status:** accepted

### Context

The game needs four pursuing characters based on the supplied professor references, a health bar, and a visible message whenever a pursuer lands a hit. The source images are turnarounds rather than rigged 3D assets, and the game already has an entity lifecycle and a DOM HUD.

### Decision

- Create four distinct stylized Three.js characters from primitive geometry, using the reference outfits and accessories to distinguish them. Keep their meshes and materials owned by each `Chaser` entity.
- Add one `Chaser` entity per character. Each steers toward the player's world-space XZ position, faces the player, and attacks within range on its own staggered cooldown. Pursuit is direct and does not add Rapier bodies or obstacle avoidance.
- Keep health in the `Player` through a small health value object. Chasers call `Player.takeDamage()`, which clamps health at zero and dispatches a damage event with the attacker and actual damage.
- Add a `HealthBar` HUD component that reads health directly from the player and listens to damage events only to show a temporary hit message.

### Alternatives considered

- **Use the reference images as billboard sprites:** rejected after choosing modeled 3D figures; billboards would remain flat and only approximate the art from a single view.
- **Load rigged GLB models:** unavailable in the supplied assets, and generating/maintaining four separate rigged files is outside this focused gameplay change.
- **Put health in a global game store:** rejected because health belongs to the player, and duplicating it would make UI synchronization less reliable.
- **Add Rapier bodies and pathfinding for pursuers:** unnecessary for simple movement on the flat meadow; direct XZ steering is sufficient for the current prototype.

### Consequences

- The four characters are low-poly approximations, not exact reconstructions of the generated reference art.
- Pursuers can pass through trees and other entities. Obstacle avoidance can be added if the behavior needs it.
- Each character uses a small number of unique primitive meshes, and its entity disposes the geometry and materials on teardown.
- The health bar follows the existing DOM HUD lifecycle, and damage notifications are removed with the component.

## 002 — Staggered chaser arrivals

- **Date:** 2026-12-09
- **Status:** partially superseded 2026-12-09 by [003](#003--randomized-spawns-and-character-names); the arrival cadence remains accepted.

### Context

Creating all four chasers at startup surrounded the player immediately and made the opening seconds too punishing. Later arrivals should also follow the player if they have moved away from the starting point.

### Decision

- A `ChaserSpawner` waits eight game seconds, then adds one configured chaser every fifteen game seconds. It stops after all four distinct characters have arrived.
- Each character's configured spawn offset is applied to the player's current world XZ position when it appears, so late arrivals enter near the active play area.
- The spawner owns the chasers it creates and destroys them if it is removed.

### Alternatives considered

- **Spawn all chasers at startup:** rejected because it overwhelms the player immediately.
- **Spawn every character at a fixed world position:** rejected because players can move far from the origin before later characters appear.
- **Repeat the four-character set forever:** rejected because there is no enemy defeat/removal loop, so repeated arrivals would accumulate indefinitely.

### Consequences

- The first pursuer appears after eight seconds; additional pursuers arrive at fifteen-second intervals.
- The game uses elapsed simulation time, so arrival timing slows with the rest of the game when the frame loop clamps a slow frame.

## 003 — Randomized spawns and character names

- **Date:** 2026-12-09
- **Status:** accepted

### Context

Fixed relative offsets made every run place the characters in the same directions. The player also requested two attackers to use specific names.

### Decision

- Keep the eight-second first arrival and fifteen-second cadence, but select each chaser's spawn point from a seeded random annulus 10–16 meters from the player's current XZ position.
- Use the existing seeded random helper with a fixed chaser seed for reproducible positions.
- Name the professor and fez-wearing professor `obeid` and `3amo samir`, respectively; retain the other two character names.

### Alternatives considered

- **Use `Math.random()` for every spawn:** rejected because spawn behavior would not be reproducible.
- **Keep the fixed cardinal offsets:** superseded because repeated spawn directions did not meet the request for randomized locations.

### Consequences

- Each spawn is near the player's current location, and the same playthrough follows the same deterministic spawn sequence.
- The new names appear in damage messages from those characters.

## 004 — Chaser combat and world-anchored HUD

- **Date:** 2026-12-09
- **Status:** accepted

### Context

The player needs to identify each chaser, see its health, react to its arrival, and fight it using the tools already available in the game.

### Decision

- Give every chaser 100 health and register it with `InteractionManager` as a tool target. Pickaxe hits deal 25 damage and axe hits deal 34 damage; the torch does not deal combat damage.
- Animate each chaser's attack, damage reaction, and fall when defeated. Stop combat immediately at zero health, then remove the chaser after its death animation finishes.
- Its existing spawner does not replace defeated characters.
- Give each chaser a `ChaserHUD` in the existing world-anchored UI slot. It projects the character's position above its head and displays its name and health bar while on screen.
- Show a short “There you are!” speech bubble above each chaser when it spawns. The HUD is created and removed with the owning entity.

### Alternatives considered

- **Damage any nearby chaser on every swing:** rejected because one tool hit could damage multiple characters and ignore the existing focused-target interaction pattern.
- **Make every tool deal damage:** rejected because the torch is a light source, not a weapon.
- **Add a separate global enemy HUD manager:** rejected because each chaser has a clear entity lifecycle and can own its own small HUD component.

### Consequences

- The player must face and approach a chaser before a pickaxe or axe hit can focus it; the existing interaction prompt communicates when “Fight” is available.
- A chaser takes four pickaxe hits or three axe hits to defeat.
- A defeated chaser remains visible for its short death animation, but cannot attack or be targeted.
- The screen-space tags follow each character and are hidden while it is outside the camera view.
