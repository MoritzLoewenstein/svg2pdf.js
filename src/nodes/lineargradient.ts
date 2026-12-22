import { Gradient } from "./gradient";
import { SvgNode } from "./svgnode";
import type { Viewport } from "../context/viewport";

export class LinearGradient extends Gradient {
  constructor(element: Element, children: SvgNode[]) {
    super("axial", element, children);
  }

  getCoordinates(units: Viewport): number[] {
    return [
      units.length(this.element.getAttribute("x1") || "0", "width"),
      units.length(this.element.getAttribute("y1") || "0", "height"),
      units.length(this.element.getAttribute("x2") || "100%", "width"),
      units.length(this.element.getAttribute("y2") || "0", "height"),
    ];
  }
}
