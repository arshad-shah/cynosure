---
"@arshad-shah/cynosure": minor
---

Shadow roots can carry only the CSS they use: the Vite adapter's new `components` option limits `virtual:cynosure/inline` to the stylesheets those components need (each once, in `styles.css` order, after the theme), and the new esbuild adapter (`@arshad-shah/cynosure/esbuild`, also for extforge) serves the same `virtual:cynosure/inline` and `virtual:cynosure/theme.css`. The build writes `styles/order.json`.
