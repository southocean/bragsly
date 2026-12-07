---
name: bragsly-layout
description: Design and review Bragsly phone and TV layouts. Load before designing shared UI, action rows, phase clocks or recap and lobby flows, and before judging Bragsly screenshots as Nam Int.
---

# Bragsly layout

Use `docs/NAM-NGU.md` for the UX standard. Work from the player's seat: what do I need to see, what can I do, and what happens if I do nothing?

## Give each zone a job

- Keep the table and hand stable across phases. Show the information a player needs to decide on the same screen as the action.
- Reserve the bottom thumb zone for controls. Keep repeated actions in the same slot and don't put passive information where a thumb covers it during a tap. On TV, use a readable shared status; never show private information.
- Check the shortest supported phone, long labels and names, the largest table, and the input-open state where relevant. Check contrast, the 8 px clearance in the UX standard, duplicate information, and whether the clock or any action is covered.

## Place the clock by its outcome

- If time picks a visible action, put the clock on that default button. If missing the deadline costs something, show readable numeric seconds through zero. Keep the clock and the action tied to the same deadline; a redraw or a submitted vote must not reset it.
- If time locks or advances a phase, **first prototype a fixed slot in the existing top status**, for example `Votes lock in` with a right-aligned `12s`. Reserve enough width for the changing number and use tabular digits where available. Keep the label visible while it matters, with no shield over the table and no separate draining bar. This placement is a candidate to test, not a QA requirement before the prototype is reviewed.
- Compare against the current near-action slot (easy to discover, but check thumb occlusion) and an expanded-to-compact top status (introduces the outcome, then saves space). For the latter, keep the same anchor and deadline and retain enough context to tell what zero does, including on late join. A toast can introduce the phase, but a long-lived overlay needs evidence it never hides useful information; don't replace the live numbers with a one-off warning.
- For a genuinely low-stakes automatic action, trial a quiet draining line **inside the bottom edge of the default button**. A full outline is optional if it suits the screen. A player should notice time passing without mistaking the line for an underline, selection or urgency signal. Keep the drain steady and the stroke even; if it wraps corners, measure speed along the actual perimeter.

## Recap and waiting room

- Give the recap two choices: **Go back** is secondary and navigates only this device; **One more game** is the shared rematch choice. No default and no expiry. A start countdown after the room has agreed is a separate phase.
- Keep **One more game** in the waiting room's bottom action row during the same postgame. Show the same readiness and allow the same action from either screen; changing views doesn't cast or withdraw a vote. Check a mixed room where some players are reading the recap and others have gone back.

## Judge from evidence

Use the same scenes for competing layouts. Ask a player to say what happens at zero and show where they'd look while tapping or typing. Prefer the least prominent treatment they can reliably understand without covering anything. Use stills for placement and legibility; use timed frames or recordings for motion, thumb conflicts when evidenced, and the transition at zero. Mark unverified behaviour as such.
