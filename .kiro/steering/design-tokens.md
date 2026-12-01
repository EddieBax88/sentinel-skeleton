---
inclusion: fileMatch
fileMatchPattern: "**/*.css"
---

# Design tokens (loads when a CSS file is in context)

- The live token values are in these two files. Use those values. Add no new color, font, or size value without the founder's approval.

#[[file:midnight-code-hunt/src/styles/theme.css]]

#[[file:dead-circuit-check/src/styles/theme.css]]

- The state colors mean the same thing in both apps: live #f5c400, fault #ff4558, dead metal #5f6a7b.
- The primary color is only for the focus ring, links, and the one primary action button.
- packages/trail-rung and packages/book-map hold no color or font value. Each app sets the tokens they read. The Book Map reads only the eleven --rung-* names the rung reads.
- packages/ghost-voltage holds no color or font value. It reads only the seven --ghost-* tokens (--ghost-ink, --ghost-night, --ghost-live, --ghost-glow, --ghost-muted, --ghost-edge, --ghost-font-name), which each app sets.
- Neither app draws moon, bat, cobweb, or pumpkin art.
