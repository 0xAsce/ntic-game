# Bahri encounter

## 001 — Gate-triggered campus fight

- **Date:** 2026-12-09
- **Status:** superseded by [Ajoun waves and Bahri finale](ajoun-waves.md)

### Context

The user wants a character named Bahri to appear and fight the player after entering the campus. The campus map replaced the prior recurring chaser and survival gameplay with a gate intro and exploration scene.

### Decision

- Spawn one named Chaser, Bahri, at the main building entrance when the player crosses the university gate; have him pursue the player from there.
- Initialize the existing interaction system at that point so Bahri can pursue and attack the player, and the player can use the existing pickaxe or axe combat.
- Trigger the player's tool impact shortly after a tap so combat does not require holding the hit key.
- Show Bahri's name and health with the existing Chaser HUD, and show player health and the fight prompt only after the encounter starts.
- Keep the encounter gate-triggered and one-time; do not restore the recurring ChaserSpawner or resource-survival loop.

### Alternatives considered

- **Restore the periodic ChaserSpawner:** rejected because the request is for one named character and campus exploration should remain the focus.
- **Make Bahri passive or non-interactive:** rejected because the user explicitly wants Bahri to fight the player.

### Consequences

- The player has their existing tools available from the beginning so combat works immediately after crossing the gate.
- Bahri starts at the main entrance rather than beside the player, making his approach part of the encounter.
- The encounter uses the current professor-style Chaser appearance; its identity is communicated by the nameplate.
- Player health and combat prompts appear only after entering the campus.
