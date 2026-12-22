import { Context } from "../context/context";
import { Viewport } from "../context/viewport";
import { NonRenderedNode } from "./nonrenderednode";
import { svgNodeAndChildrenVisible } from "../utils/node";
import { Rect } from "../utils/geometry";
import type { Matrix } from "@moritzloewenstein/jspdf";

export class Pattern extends NonRenderedNode {
  async apply(context: Context): Promise<void> {
    const id = this.element.getAttribute("id");
    if (!id) {
      return;
    }

    // the transformations directly at the node are written to the pattern transformation matrix
    const bBox = this.getBoundingBox(context);
    const pattern = context.pdf.TilingPattern(
      [bBox[0], bBox[1], bBox[0] + bBox[2], bBox[1] + bBox[3]],
      bBox[2],
      bBox[3],
    );

    context.pdf.beginTilingPattern(pattern);
    try {
      for (const child of this.children) await child.render(context);
    } finally {
      context.pdf.endTilingPattern(
        context.refsHandler.generateKey(id, null),
        pattern,
      );
    }
  }

  protected getBoundingBoxCore(context: Context): Rect {
    const units =
      this.element.getAttribute("patternUnits") === "userSpaceOnUse"
        ? context.viewport
        : new Viewport(1, 1);
    return [
      units.length(this.element.getAttribute("x") ?? "0", "width"),
      units.length(this.element.getAttribute("y") ?? "0", "height"),
      units.length(this.element.getAttribute("width") ?? "0", "width"),
      units.length(this.element.getAttribute("height") ?? "0", "height"),
    ];
  }

  protected computeNodeTransformCore(context: Context): Matrix {
    return context.pdf.unitMatrix;
  }

  isVisible(parentVisible: boolean, context: Context): boolean {
    return svgNodeAndChildrenVisible(this, parentVisible, context);
  }
}
