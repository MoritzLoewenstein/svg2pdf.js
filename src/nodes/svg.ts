import { Context } from "../context/context";
import { parseFloats } from "../utils/parsing";
import { getAttribute, svgNodeAndChildrenVisible } from "../utils/node";
import { ContainerNode } from "./containernode";
import { computeViewBoxTransform, parseTransform } from "../utils/transform";
import type { Matrix } from "@moritzloewenstein/jspdf";
import { Viewport } from "../context/viewport";
import { Rect } from "../utils/geometry";

export class Svg extends ContainerNode {
  isVisible(parentVisible: boolean, context: Context): boolean {
    return svgNodeAndChildrenVisible(this, parentVisible, context);
  }

  async render(context: Context): Promise<void> {
    if (
      !this.isVisible(context.attributeState.visibility !== "hidden", context)
    ) {
      return;
    }

    const x = this.getX(context);
    const y = this.getY(context);
    const width = this.getWidth(context);
    const height = this.getHeight(context);
    const box = this.getViewBox();
    if (box && (box.length !== 4 || box[2] <= 0 || box[3] <= 0)) return;

    let transform: Matrix = context.transform;
    if (this.element.hasAttribute("transform")) {
      // SVG 2 allows transforms on SVG elements
      // "The transform should be applied as if the ‘svg’ had a parent element with that transform set."

      transform = context.pdf.matrixMult(
        parseTransform(this.element.getAttribute("transform")!, context),
        transform,
      );
    }

    context.pdf.saveGraphicsState();
    try {
      context.pdf.setCurrentTransformationMatrix(transform);

      if (
        !context.withinUse &&
        getAttribute(this.element, context.styleSheets, "overflow") !==
          "visible"
      ) {
        // establish a new viewport
        context.pdf.rect(x, y, width, height).clip().discardPath();
      }

      await super.render(
        context.clone({
          transform: context.pdf.unitMatrix,
          viewport: box
            ? new Viewport(box[2], box[3])
            : new Viewport(width, height),
        }),
      );
    } finally {
      context.pdf.restoreGraphicsState();
    }
  }

  computeNodeTransform(context: Context): Matrix {
    return this.computeNodeTransformCore(context);
  }

  protected computeNodeTransformCore(context: Context): Matrix {
    if (context.withinUse) {
      return context.pdf.unitMatrix;
    }

    const x = this.getX(context);
    const y = this.getY(context);

    const viewBox = this.getViewBox();
    let nodeTransform;
    if (viewBox) {
      const width = this.getWidth(context);
      const height = this.getHeight(context);
      nodeTransform = computeViewBoxTransform(
        this.element,
        viewBox,
        x,
        y,
        width,
        height,
        context,
      );
    } else {
      nodeTransform = context.pdf.Matrix(1, 0, 0, 1, x, y);
    }
    return nodeTransform;
  }

  private getWidth(context: Context) {
    if (this.isOutermostSvg(context)) return context.svg2pdfParameters.width;
    return context.viewport.length(
      getAttribute(this.element, context.styleSheets, "width") ?? "100%",
      "width",
    );
  }

  private getHeight(context: Context) {
    if (this.isOutermostSvg(context)) return context.svg2pdfParameters.height;
    return context.viewport.length(
      getAttribute(this.element, context.styleSheets, "height") ?? "100%",
      "height",
    );
  }

  private x: number | undefined;
  private getX(context: Context) {
    if (this.x !== undefined) {
      return this.x;
    }
    if (this.isOutermostSvg(context)) {
      return (this.x = 0);
    }
    const xAttr = getAttribute(this.element, context.styleSheets, "x");
    return (this.x = xAttr ? parseFloat(xAttr) : 0);
  }

  private y: number | undefined;
  private getY(context: Context) {
    if (this.y !== undefined) {
      return this.y;
    }
    if (this.isOutermostSvg(context)) {
      return (this.y = 0);
    }
    const yAttr = getAttribute(this.element, context.styleSheets, "y");
    return (this.y = yAttr ? parseFloat(yAttr) : 0);
  }

  private viewBox: Rect | undefined;
  private getViewBox(): Rect | undefined {
    if (this.viewBox !== undefined) {
      return this.viewBox;
    }

    const viewBox = this.element.getAttribute("viewBox");
    return (this.viewBox = viewBox ? parseFloats(viewBox) : undefined);
  }

  private isOutermostSvg(context: Context) {
    return context.svg2pdfParameters.element === this.element;
  }
}
