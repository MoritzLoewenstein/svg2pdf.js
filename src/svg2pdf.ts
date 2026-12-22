/** @license
 * Copyright (c) 2012 Willow Systems Corporation, https://github.com/willowsystems
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
 * LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
 * WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 * ====================================================================
 */

import { Context } from "./context/context";
import { ReferencesHandler } from "./context/referenceshandler";
import { StyleSheets } from "./context/stylesheets";
import { TextMeasure } from "./context/textmeasure";
import { Viewport } from "./context/viewport";
import { parse } from "./parse";
import type { jsPDF } from "@moritzloewenstein/jspdf";

export interface Svg2PdfOptions {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Draw an SVG directly into the document using PDF graphics and text operators. */
export async function svg2pdf(element: SVGSVGElement, doc: jsPDF, options: Svg2PdfOptions) {
  const { x, y, width, height } = options;
  if (
    ![x, y, width, height].every(Number.isFinite) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError(
      "Expected finite SVG coordinates and positive dimensions.",
    );
  }
  if (!element.hasAttribute("viewBox")) {
    const w = element.width.baseVal.value;
    const h = element.height.baseVal.value;
    if (w > 0 && h > 0) {
      element = element.cloneNode(true) as SVGSVGElement;
      element.setAttribute("viewBox", `0 0 ${w} ${h}`);
    }
  }
  const ids = Object.create(null);
  const textMeasure = new TextMeasure();
  const context = new Context(doc, {
    refsHandler: new ReferencesHandler(ids),
    styleSheets: new StyleSheets(element),
    viewport: new Viewport(width, height),
    svg2pdfParameters: { element, x, y, width, height },
    textMeasure,
  });
  const node = parse(element, ids);
  const advanced = doc.isAdvancedAPI();
  if (!advanced) doc.advancedAPI();
  doc.saveGraphicsState();
  try {
    doc.setCurrentTransformationMatrix(doc.Matrix(1, 0, 0, 1, x, y));
    doc.setLineWidth(context.attributeState.strokeWidth);
    doc.setFillColor(0, 0, 0);
    doc.setTextColor(0, 0, 0);
    doc.setFont(context.attributeState.fontFamily, "normal");
    doc.setFontSize(context.attributeState.fontSize * doc.internal.scaleFactor);
    await node.render(context);
  } finally {
    doc.restoreGraphicsState();
    if (!advanced) doc.compatAPI();
    textMeasure.cleanupTextMeasuring();
  }
}
