# Campus map

## 001 — Bounded campus exploration

- **Date:** 2026-12-09
- **Status:** superseded for combat scope on 2026-12-09 by [Bahri encounter](bahri-encounter.md); campus layout decisions remain active.

### Context

The player should explore the campus around the supplied Université Constantine 2 entrance instead of traversing an endless forest. The user selected a stylized campus and exploration without survival systems.

### Decision

- Replace the generated forest and infinite ground with one finite campus: an entry gate, perimeter fences, paved walkways, courtyards, two academic buildings, a side pavilion, benches, lamps, trees, and fountains.
- Use Three.js primitives for the campus architecture and Rapier colliders for buildings and map boundaries. Keep the main walkway open through the entrance.
- Model the main building from the supplied `ntic2.jpeg` reference with 3D geometry for its tiled block, glass atrium and towers, side wings, entrance, and stairs.
- Model a right-side open gazebo, stairs, and fountain pool from the supplied `sok.jpeg` reference.
- Keep the player controls, camera, footsteps, jumping, and ambient day/night lighting. The original no-combat choice is superseded by the single gate-triggered encounter decision.
- Retain the gate walkthrough as the transition into campus exploration.

### Alternatives considered

- **Keep the endless forest and add campus buildings around the gate:** rejected because the world would still read as an endless jungle.
- **Load a detailed campus model:** rejected because only the entrance reference is available and no campus model or plan was supplied.
- **Restore the full survival system:** rejected because the requested change is one named encounter, not a return to the endless survival game.

### Consequences

- The campus is a stylized, bounded approximation; the main building is modeled from the reference rather than reproducing every architectural detail.
- The side pavilion uses the same stylized primitive geometry rather than a detailed imported model.
- Buildings are exterior landmarks and physical boundaries; entering their interiors is not part of this change.
- Landscaped trees remain as campus greenery, but no procedural forest chunks are generated.
