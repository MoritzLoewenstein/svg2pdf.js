# @moritzloewenstein/svg2pdf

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
