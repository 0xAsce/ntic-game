# Mobile controls

- Date: 2026-12-10
- Status: Accepted

## Context

The game currently reads keyboard and mouse state through `InputManager`. It also has to work on touch devices where there is no keyboard or mouse.

## Decision

Add an optically similar touch HUD component that emits the existing `KeyCode` input state through `InputManager`:

- a touch joystick sets `KeyW`, `KeyA`, `KeyS`, and `KeyD`;
- the jump, run, attack, and interact buttons set `Space`, `ShiftLeft`, `MouseLeft`, and `KeyE`;
- the tool button cycles through the player's unlocked tools.

The controls are hidden on devices without coarse pointers and use safe-area offsets for phones with notches or gesture areas.

## Rejected alternatives

- Adding mobile branches to `Player`, `InteractionManager`, or entity behavior. This would duplicate existing input and interaction rules.
- Implementing a separate touch event system. It would need its own lifecycle and could drift from keyboard behavior.
- Camera swipe controls. The existing follow camera is fixed behind the player, and movement can remain fully usable without introducing a second camera state system.

## Consequences

Mobile input follows the same held-key and interaction edge behavior as desktop input. Touch controls share `UIComponent` teardown and are removed during HMR cleanup. The phone layout hides the desktop bottom-left loadout while the tool-cycle button exposes the same selection feature.
