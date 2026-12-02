---
inclusion: fileMatch
fileMatchPattern: "**/*.css"
---

# Design tokens (loads when a CSS file is in context)

- There are three founder-approved themes: dark, light, and high-contrast. Their values live in these two files (the dark values at the top of each, then a light block and a high-contrast block). Use those values. Add no new color, font, or size value, and no fourth theme, without the founder's approval.

#[[file:midnight-code-hunt/src/styles/theme.css]]

#[[file:dead-circuit-check/src/styles/theme.css]]

- The state colors (live, fault, dead metal) mean the same thing in both apps and in all three themes. Their dark values are live #f5c400, fault #ff4558, and dead metal #5f6a7b. The light and high-contrast values are in the two theme files.
- The primary color is only for the focus ring, links, and the one primary action button.
- packages/trail-rung and packages/book-map hold no color or font value. Each app sets the tokens they read. The Book Map reads only the eleven --rung-* names the rung reads.
- packages/ghost-voltage holds no color or font value. It reads only the seven --ghost-* tokens (--ghost-ink, --ghost-night, --ghost-live, --ghost-glow, --ghost-muted, --ghost-edge, --ghost-font-name), which each app sets.
- Neither app draws moon, bat, cobweb, or pumpkin art. The one exception is the theme button's single control icon (moon, sun, or half circle), drawn with currentColor.
- In the light theme the page has no glow, halo, or dark blur behind the brand, the headline, or the top-left of the page. The grid lines stay.
