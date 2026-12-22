import { applyAttributes, parseAttributes } from "../applyparseattributes";
import { Context } from "../context/context";
import { getAttribute } from "../utils/node";
import { SvgNode } from "./svgnode";
import { applyClipPath, getClipPathNode } from "../utils/applyclippath";

export abstract class RenderedNode extends SvgNode {
  async render(parentContext: Context): Promise<void> {
    if (
      !this.isVisible(
        parentContext.attributeState.visibility !== "hidden",
        parentContext,
      )
    ) {
      return;
    }

    const context = parentContext.clone();
    context.transform = context.pdf.matrixMult(
      this.computeNodeTransform(context),
      parentContext.transform,
    );

    parseAttributes(context, this);

    const clipPathAttribute = getAttribute(
      this.element,
      context.styleSheets,
      "clip-path",
    );
    const clip =
      clipPathAttribute && getClipPathNode(clipPathAttribute, this, context);
    if (clip && !clip.isVisible(true, context)) return;
    const save = clip || !context.withinClipPath;
    if (save) context.pdf.saveGraphicsState();
    try {
      if (clip) await applyClipPath(this, clip, context);
      applyAttributes(context, parentContext, this.element);
      await this.renderCore(context);
    } finally {
      if (save) context.pdf.restoreGraphicsState();
    }
  }

  protected abstract renderCore(context: Context): Promise<void>;
}
