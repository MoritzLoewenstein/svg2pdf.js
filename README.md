# @moritzloewenstein/svg2pdf

> **Retired: migrate to `@moritzloewenstein/jspdf/svg`.** This fork and the npm package `@moritzloewenstein/svg2pdf` are no longer maintained. Existing npm versions remain available. This retirement applies only to this fork, not upstream yWorks/svg2pdf.js.
>
> See the [maintained SVG migration guide](https://github.com/MoritzLoewenstein/pdf-engines/tree/main/packages/jspdf#vector-svg-in-node-workers-and-browsers).

## Migrate to scoped jsPDF 6

Remove the retired package and install scoped jsPDF 6 with its SVG renderer peer:

```shell
npm uninstall @moritzloewenstein/svg2pdf
npm install @moritzloewenstein/jspdf@^6 @moritzloewenstein/svg-pdf@^0.2.0
```

Before, with the retired package:

```ts
import { jsPDF } from "@moritzloewenstein/jspdf";
import { svg2pdf } from "@moritzloewenstein/svg2pdf";

const doc = new jsPDF();
const element = document.querySelector("svg");
const options = { x: 10, y: 20, width: 100, height: 50 };
if (element) await svg2pdf(element, doc, options);
const bytes = doc.toUint8Array();
```

After, with scoped jsPDF 6:

```ts
import { jsPDF } from "@moritzloewenstein/jspdf";
import { renderSvg } from "@moritzloewenstein/jspdf/svg";

const doc = new jsPDF();
const element = document.querySelector("svg");
const options = { x: 10, y: 20, width: 100, height: 50 };
if (element) {
  const warnings = renderSvg(doc, element.outerHTML, options);
  for (const warning of warnings) console.warn(warning);
}
const bytes = doc.toUint8Array();
```

`renderSvg` is synchronous: pass the document first and SVG markup second, without `await`. Coordinates use document units. In Node and workers, pass an SVG string directly instead of using a DOM element. The replacement supports Node 26+, modern browsers and workers; it is not the unscoped upstream `jspdf` package.

Use self-contained markup. `element.outerHTML` does not capture computed styles, inherited page CSS or external stylesheets, so include required styles and definitions in the SVG itself. The returned string array reports unsupported features and skipped external images; review these warnings when migrating. Embedded bitmaps need the corresponding document codec. Filters and masks are unsupported. Register custom fonts on the document and use the replacement's `font(family, weight, style)` option to select them. Check your SVG output before adopting the replacement; this is a different renderer, not a drop-in compatibility guarantee.

## Legacy usage and development

The following documents the retired package for existing consumers and historical development only.

Draw a self-contained SVG element into a browser PDF. This ESM fork of [yWorks/svg2pdf.js 2.10.0](https://github.com/yWorks/svg2pdf.js/tree/v2.10.0) uses the supplied document's resource constructors. It never imports jsPDF at runtime or registers a global plugin.

```ts
import { jsPDF } from "@moritzloewenstein/jspdf";
import { svg2pdf } from "@moritzloewenstein/svg2pdf";

const doc = new jsPDF();
const element = document.querySelector("svg");
if (element) await svg2pdf(element, doc, { x: 10, y: 20, width: 100, height: 50 });
const bytes = doc.toUint8Array();
```

Use document units. Await each draw before reusing the document. Paths, text, clipping, gradients and tiling patterns stay vector. Embedded bitmap data requires the matching document codec. External images and stylesheets are ignored. Filters and masks are unsupported. Gradient stop opacity is averaged.

With Node 26, run `npm ci`, `npx playwright install chromium --only-shell`, then `npm test`. Vite builds the ESM entry point, TypeScript checks the renderer in strict mode and emits declarations, and Vitest renders the upstream SVG fixtures in Chromium. The original byte snapshots target jsPDF 4 and remain for reference only. The jsPDF adapter tests cover PDF.js pixel fidelity and text extraction.

MIT. See LICENSE for upstream authors and dist/LICENSE.txt for bundled dependency notices.
