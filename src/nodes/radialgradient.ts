import { Gradient } from "./gradient";
import { SvgNode } from "./svgnode";
import type { Viewport } from "../context/viewport";

export class RadialGradient extends Gradient {
  constructor(element: Element, children: SvgNode[]) {
    super("radial", element, children);
  }

  getCoordinates(units: Viewport): number[] {
    const cx = this.element.getAttribute("cx");
    const cy = this.element.getAttribute("cy");
    const fx = this.element.getAttribute("fx");
    const fy = this.element.getAttribute("fy");
    return [
      units.length(fx || cx || "50%", "width"),
      units.length(fy || cy || "50%", "height"),
      0,
      units.length(cx || "50%", "width"),
      units.length(cy || "50%", "height"),
      units.length(this.element.getAttribute("r") || "50%", "radius"),
    ];
  }
}
