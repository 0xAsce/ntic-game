# Ajoun waves and Bahri finale

## 001 — Sequential campus encounter

- **Date:** 2026-12-09
- **Status:** accepted

### Context

The campus fight now starts after the player crosses the gate. The user wants the security character shown in `sec.jpeg`, named Ajoun, to appear repeatedly with increasing health, followed by Bahri after ten Ajoun defeats, with visible progress.

### Decision

- Replace the single-Bahri spawn with a gate-triggered `CampusEncounter` that owns one active opponent at a time.
- Spawn ten Ajouns sequentially from the main building entrance, using a procedural security-guard model inspired by `sec.jpeg` and compatible with the existing Chaser animations.
- Start Ajoun at 100 health and add 25 health for each subsequent Ajoun. Spawn Bahri with 400 health after Ajoun ten is defeated.
- Advance to the next opponent after the prior opponent's death animation completes.
- Show an Ajoun defeat progress bar from 0/10 to 10/10; identify Bahri as the final fight and retain the completed bar during that fight.
- Keep the existing Chaser combat, name/health HUD, gate trigger, and player health behavior.

### Alternatives considered

- **Spawn all opponents at once:** rejected because the request describes a new opponent appearing after each defeat.
- **Reuse the professor appearance or show `sec.jpeg` as a flat image:** rejected in favor of a 3D security-guard appearance that fits the existing animated character model.
- **Increase opponent damage instead of health:** rejected because the requested difficulty progression is specifically more health.

### Consequences

- The encounter owns progression state; the HUD reads that state without storing a duplicate.
- Ajouns and Bahri share the same combat and death lifecycle, with per-opponent maximum health supplied through Chaser configuration.
- The previous single-Bahri encounter decision is retained as historical context in `bahri-encounter.md`.

## 002 — Defeat reward drops and weapon unlocks

- **Date:** 2026-12-10
- **Status:** accepted

### Context

The user wants every defeated opponent to produce either a health boost or a new weapon, with additional attack choices available to the player.

### Decision

- Spawn a collectible reward at each defeated opponent's location after its death animation.
- Alternate health boosts with the next unique weapon drop: Sword, Spear, Hammer, and Mace appear on every second defeat until all four are unlocked. Later defeats grant health boosts.
- Collect health boosts with the interaction key; each increases both current and maximum health by 25.
- Unlock each weapon on collection, equip it immediately, and select it with keys 4–7. Keep existing Pickaxe, Axe, and Torch on keys 1–3.
- Give each weapon its own procedural 3D model and damage value, and show unlocked weapon keys and the selected weapon in the HUD.
- While the player is swinging a weapon, prioritize tool-specific combat targets over tool-less pickups so nearby rewards do not block attacks.

### Alternatives considered

- **Grant rewards automatically:** rejected because visible collectible drops make the reward easy to notice and give the player control over collection.
- **Reuse existing weapon models:** rejected because the existing asset only provides the Pickaxe, Axe, and Torch.
- **Let pickups keep focus during an attack:** rejected because a nearby tool-less reward could prevent a weapon hit from reaching an opponent.

### Consequences

- `Player` owns health growth and unlocked-weapon state; rewards update those values through the pickup interaction.
- Every encounter defeat creates one reward drop, including the final Bahri fight.
- New weapon models are uniquely owned and disposed when the player switches weapons or removes the pickup.

## 003 — Stronger Bahri with eye lasers

- **Date:** 2026-12-10
- **Status:** accepted

### Context

After the Ajoun progression, Bahri should be a stronger boss and use an eye-laser attack rather than relying only on close-range attacks.

### Decision

- Increase Bahri's maximum health from 400 to 650, melee damage from 8 to 14, and melee cooldown to 1.6 seconds.
- Give Bahri a ranged laser attack that reaches 20 units, deals 22 damage, has a 0.55-second windup and a 3.5-second cooldown, and renders twin beams from the eye positions to the player's upper body.
- Cancel the windup if the player leaves laser range, gets into melee range, or interrupts Bahri with a hit reaction.

### Alternatives considered

- **Apply laser damage instantly without a visible windup:** rejected because the windup gives the player a chance to react.
- **Spawn separate projectile entities:** rejected because a short-lived aimed beam matches the requested eye laser without adding projectile physics or ownership.

### Consequences

- Laser behavior is optional per Chaser configuration and is enabled only for Bahri.
- Beam meshes are owned by the Chaser and disappear when the beam duration expires or Bahri is defeated.
