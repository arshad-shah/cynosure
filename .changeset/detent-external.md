---
"@arshad-shah/cynosure": patch
---

`@arshad-shah/detent` is no longer bundled into the package: Cynosure imports the installed copy, so a product that also uses detent ships it once, and detent fixes reach products without a Cynosure release. The inline stylesheet's type is now `string` (the `.d.ts` no longer holds the whole stylesheet as a literal type), and the data modules `styles/generated-css` and `icons/keywords` no longer ship a source map (about 370 kB less in the package).
