import { Context } from "../context/context";
import { defaultBoundingBox } from "../utils/bbox";
import { NonRenderedNode } from "./nonrenderednode";
import { getAttribute, svgNodeAndChildrenVisible } from "../utils/node";
import { Rect } from "../utils/geometry";
import { RGBColor } from "../utils/rgbcolor";
import { SvgNode } from "./svgnode";
import type { Matrix, ShadingPatternType } from "@moritzloewenstein/jspdf";
import { parseColor } from "../utils/parsing";
import { StyleSheets } from "../context/stylesheets";
import { Viewport } from "../context/viewport";

export abstract class Gradient extends NonRenderedNode {
  private readonly pdfGradientType: ShadingPatternType;
  private contextColor: RGBColor | null | undefined;
  private stops: StopData[] | undefined;

  protected constructor(
    pdfGradientType: ShadingPatternType,
    element: Element,
    children: SvgNode[],
  ) {
    super(element, children);
    this.pdfGradientType = pdfGradientType;
    this.contextColor = undefined;
  }

  async apply(context: Context): Promise<void> {
    const id = this.element.getAttribute("id");
    if (!id) {
      return;
    }

    const colors: StopData[] = this.getStops(context.styleSheets);
    // A PDF shading has one graphics state, so approximate varying alpha by its mean.
    const opacity =
      colors.reduce((sum, stop) => sum + stop.opacity, 0) / colors.length;
    const gState = opacity === 1 ? undefined : context.pdf.GState({ opacity });

    const units =
      this.element.getAttribute("gradientUnits") === "userSpaceOnUse"
        ? context.viewport
        : new Viewport(1, 1);
    const pattern = context.pdf.ShadingPattern(
      this.pdfGradientType,
      this.getCoordinates(units),
      colors,
      gState,
    );
    context.pdf.addShadingPattern(
      context.refsHandler.generateKey(id, null),
      pattern,
    );
  }

  abstract getCoordinates(units: Viewport): number[];

  public getStops(styleSheets: StyleSheets): StopData[] {
    if (this.stops) {
      return this.stops;
    }

    // Only need to calculate contextColor once
    if (this.contextColor === undefined) {
      this.contextColor = null;
      let ancestor: SvgNode | null = this as SvgNode;
      while (ancestor) {
        const colorAttr = getAttribute(ancestor.element, styleSheets, "color");
        if (colorAttr) {
          this.contextColor = parseColor(colorAttr, null);
          break;
        }
        ancestor = ancestor.getParent();
      }
    }

    const stops: StopData[] = [];
    this.children.forEach((stop) => {
      if (stop.element.tagName.toLowerCase() === "stop") {
        const colorAttr = getAttribute(stop.element, styleSheets, "color");
        const color = parseColor(
          getAttribute(stop.element, styleSheets, "stop-color") || "",
          colorAttr
            ? { color: parseColor(colorAttr, null) }
            : { color: this.contextColor as RGBColor | null },
        );
        const opacity = parseFloat(
          getAttribute(stop.element, styleSheets, "stop-opacity") || "1",
        );
        stops.push({
          offset: Gradient.parseGradientOffset(
            stop.element.getAttribute("offset") || "0",
          ),
          color: [color.r, color.g, color.b],
          opacity,
        });
      }
    });

    // jsPDF interpolates linearly between neighbouring stops, so stops sharing the offset 0 (or 1)
    // would be smeared into a visible ramp. As in the SVG spec, only the latter stop at 0 and the
    // former stop at 1 are ever painted, so the outer duplicates are dropped.
    while (stops.length > 1 && stops[0].offset <= 0 && stops[1].offset <= 0) {
      stops.shift();
    }
    while (
      stops.length > 1 &&
      stops[stops.length - 1].offset >= 1 &&
      stops[stops.length - 2].offset >= 1
    ) {
      stops.pop();
    }

    return (this.stops = stops);
  }

  protected getBoundingBoxCore(context: Context): Rect {
    return defaultBoundingBox(this.element, context);
  }
  protected computeNodeTransformCore(context: Context): Matrix {
    return context.pdf.unitMatrix;
  }
  isVisible(parentVisible: boolean, context: Context): boolean {
    return svgNodeAndChildrenVisible(this, parentVisible, context);
  }

  /**
   * Convert percentage to decimal
   */
  static parseGradientOffset(value: string): number {
    const parsedValue = parseFloat(value);
    if (!isNaN(parsedValue) && value.indexOf("%") >= 0) {
      return parsedValue / 100;
    }
    return parsedValue;
  }
}

export interface StopData {
  color: number[];
  opacity: number;
  offset: number;
}
