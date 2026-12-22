import { Fill, FillData } from "./Fill";
import { Context } from "../context/context";
import { computeViewBoxTransform, parseTransform } from "../utils/transform";
import { parseFloats } from "../utils/parsing";
import { getAttribute } from "../utils/node";
import { Pattern } from "../nodes/pattern";
import { GraphicsNode } from "../nodes/graphicsnode";

export class PatternFill implements Fill {
  private readonly key: string;
  private readonly pattern: Pattern;

  constructor(key: string, pattern: Pattern) {
    this.key = key;
    this.pattern = pattern;
  }

  async getFillData(
    forNode: GraphicsNode,
    context: Context,
  ): Promise<FillData | undefined> {
    await context.refsHandler.getRendered(this.key, null, (node) =>
      (node as Pattern).apply(
        new Context(context.pdf, {
          refsHandler: context.refsHandler,
          textMeasure: context.textMeasure,
          styleSheets: context.styleSheets,
          viewport: context.viewport,
          svg2pdfParameters: context.svg2pdfParameters,
        }),
      ),
    );

    const { element } = this.pattern;
    const [left, top, w, h] = forNode.getBoundingBox(context);
    let [tx, ty, width, height] = this.pattern.getBoundingBox(context);
    if (element.getAttribute("patternUnits") !== "userSpaceOnUse") {
      tx = left + tx * w;
      ty = top + ty * h;
      width *= w;
      height *= h;
    }
    // Express the tile bounds and repeat distance in its content coordinate system.
    let content = context.pdf.unitMatrix;
    const viewBox = element.getAttribute("viewBox");
    if (viewBox) {
      content = computeViewBoxTransform(
        element,
        parseFloats(viewBox),
        0,
        0,
        width,
        height,
        context,
      );
    } else if (
      element.getAttribute("patternContentUnits") === "objectBoundingBox"
    ) {
      content = context.pdf.Matrix(w, 0, 0, h, 0, 0);
    }
    const xStep = width / content.sx;
    const yStep = height / content.sy;
    const x0 = -content.tx / content.sx;
    const y0 = -content.ty / content.sy;

    let patternTransformMatrix = context.pdf.unitMatrix;
    const patternTransform = getAttribute(
      this.pattern.element,
      context.styleSheets,
      "patternTransform",
      "transform",
    );
    if (patternTransform) {
      patternTransformMatrix = parseTransform(patternTransform, context);
    }

    let matrix = context.pdf.matrixMult(
      content,
      context.pdf.Matrix(1, 0, 0, 1, tx, ty),
    );
    matrix = context.pdf.matrixMult(matrix, patternTransformMatrix);
    matrix = context.pdf.matrixMult(matrix, context.transform);

    // PDF tiling matrices use page space, independent of the current graphics transform.
    const { x = 0, y = 0 } = context.svg2pdfParameters;
    const scale = context.pdf.internal.scaleFactor;
    const offset = context.pdf.internal.pageSize.getHeight() * (1 - scale);
    matrix = context.pdf.matrixMult(
      matrix,
      context.pdf.Matrix(scale, 0, 0, scale, x * scale, y * scale + offset),
    );

    return {
      key: context.refsHandler.generateKey(this.key, null),
      boundingBox: [x0, y0, x0 + xStep, y0 + yStep],
      xStep,
      yStep,
      matrix,
    };
  }
}
