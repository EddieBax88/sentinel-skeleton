---
inclusion: always
---

# Repository Structure

```
sentinel-skeleton/
├── packages/
│   ├── skeleton-core/         # Shared engine and extension contracts, plus the pure theme choice
│   ├── trail-rung/            # Shared rung view (React), plus the theme button and its provider, used by both apps
│   ├── book-map/              # Shared Book Map view (React), used by both apps
│   ├── ghost-voltage/         # Shared guide, Audio switch, and app switcher (React), used by both apps and the example pack
│   └── checked-facts-mcp/     # Local developer tool (MCP server), NOT an app
├── midnight-code-hunt/    # App 1 — timed NEC navigation drills
├── dead-circuit-check/    # App 2 — field calculators
└── creaky-ladder-check/   # Example pack on the kit (OSHA ladders), not an app
```

The repository is still **one shared core** (`packages/skeleton-core`), **one shared rung view** (`packages/trail-rung`), **one shared Book Map view** (`packages/book-map`), **one shared guide** (`packages/ghost-voltage`: Ghost Voltage, the Audio switch, and the two-app switcher), **two separate apps in two separate folders** (`midnight-code-hunt` and `dead-circuit-check`), and **one local developer tool that is not an app** (`packages/checked-facts-mcp`). The tool imports app data and logic and holds none of its own.

`creaky-ladder-check` is an example pack built on the kit. It is not one of the two apps. It also uses the shared guide: its own Ghost Voltage, one Audio switch, and a "Watch Ghost run it" run on the first checked drill, with its own small run code and no import from either app. Its rung carries safety labels in place of the electrical ones, its top bar shows the same three-entry pill as the two apps (the two apps as links, then this pack as the current entry), and its run says four lines in order: a start line with no pick, an ask line about the first checked drill where the picks begin, a path line while the picks go on, and an end line when the rung is lit.

The server is a local, offline developer tool and not part of the deploys.

## Rules

- `packages/skeleton-core` holds the shared engine, the `defineCalcPlugin` / `defineCodeTrail` / `defineTermPack` contracts, and the pure theme choice (the three theme ids, the cycle order, and the one saved value). No app-specific code belongs here.
- Calculator plug-ins and drill packs live inside their respective app folder (`midnight-code-hunt/` or `dead-circuit-check/`), never in the core.
- Term pack data files live in the app folders (`midnight-code-hunt/` or `dead-circuit-check/`), never in the core.
- Each app folder is a standalone Vite + React workspace package.
- `packages/trail-rung` holds the shared rung view, and the presentational theme button and its provider (`ThemeCycler` and `ThemeProvider`). It contains no electrical-code name, no app-specific name, and no color or font value. Each app sets the tokens it reads.
- `packages/book-map` holds the shared Book Map view only. It contains no electrical-code name, no app-specific name, no code-book word, and no color or font value. Each app sets the tokens it reads.
- `packages/ghost-voltage` holds the shared guide only: the Ghost Voltage drawing and its speech bubble row, the one Audio switch for the sound cues and the voice, and the two-app switcher. It contains no electrical-code name, no app-specific name, no code-book word, and no color or font value. It reads only --ghost-* tokens, which each app sets.
