import { parseRGB } from "./parseRGB";

export class RGBColor {
  ok = false;
  r = 0;
  g = 0;
  b = 0;
  a?: number;

  constructor(value?: string) {
    if (!value) return;
    const hex = parseRGB(value.replace(/^#/, ""));
    if (!hex) return;
    this.ok = true;
    [this.r, this.g, this.b] = Uint8Array.fromHex(hex.slice(1));
  }

  toRGBA() {
    return `rgba(${this.r},${this.g},${this.b},${this.a ?? 1})`;
  }
}
