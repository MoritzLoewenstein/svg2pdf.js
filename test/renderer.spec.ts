import { expect, it } from "vitest";
import { jsPDF } from "@moritzloewenstein/jspdf";
import { png } from "@moritzloewenstein/jspdf/png";
import { svg2pdf } from "@moritzloewenstein/svg2pdf";

function parse(xml: string) {
  const root = new DOMParser().parseFromString(xml, "image/svg+xml").documentElement;
  if (!(root instanceof SVGSVGElement)) throw new Error(root.outerHTML.slice(0, 200));
  return root;
}

const fixtures = import.meta.glob<string>("./**/*.svg", { query: "?raw", import: "default" });
for (const [name, load] of Object.entries(fixtures)) {
  it(name, async () => {
    const root = parse(await load());
    const width = root.width.baseVal.value || root.viewBox.baseVal.width || 300;
    const height = root.height.baseVal.value || root.viewBox.baseVal.height || 150;
    const doc = new jsPDF({ unit: "pt", imageCodecs: [png] });
    await svg2pdf(root, doc, { x: 0, y: 0, width, height });
    expect(doc.isAdvancedAPI()).toBe(false);
    const output = new TextDecoder().decode(doc.toUint8Array());
    expect(output).toMatch(/^%PDF-/);
    expect(output).not.toMatch(/\b(?:NaN|Infinity)\b/);
  });
}

it("keeps resources local to each draw, without mutating the supplied SVG", async () => {
  const doc = new jsPDF({ unit: "pt" });
  const root = parse(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40">
    <defs><linearGradient id="g"><stop stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient>
    <pattern id="p" width="25%" height="100%" viewBox="0 0 10 10"><path d="M0 0H5V10H0Z"/></pattern></defs>
    <rect width="40" height="10" fill="url(#g)"/><rect y="10" width="40" height="10" fill="url(#p)"/>
    <text y="35">Vector</text></svg>`);
  doc.advancedAPI();
  for (const x of [10, 90]) await svg2pdf(root, doc, { x, y: 5, width: 40, height: 40 });
  expect(doc.isAdvancedAPI()).toBe(true);
  doc.compatAPI();
  expect(root.hasAttribute("viewBox")).toBe(false);
  const output = new TextDecoder().decode(doc.toUint8Array());
  expect(output.match(/\/ShadingType 2/g)).toHaveLength(2);
  // A transformed tile has both a definition and a positioned copy. Check actual uses.
  expect(new Set(output.match(/\/P\d+ scn/g)).size).toBe(2);
  expect(output).toContain("(Vector)");
  expect(output).not.toContain("/Subtype /Image");
});
