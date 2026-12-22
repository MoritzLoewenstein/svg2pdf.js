import { Context } from "../context/context";
import { ReferencesHandler } from "../context/referenceshandler";
import { StyleSheets } from "../context/stylesheets";
import { parse } from "../parse";
import { defaultBoundingBox } from "../utils/bbox";
import { svgNodeIsVisible } from "../utils/node";
import { computeViewBoxTransform } from "../utils/transform";
import { GraphicsNode } from "./graphicsnode";

const decoder = new TextDecoder();

export class ImageNode extends GraphicsNode {
  protected async renderCore(context: Context) {
    const href =
      this.element.getAttribute("href") ??
      this.element.getAttribute("xlink:href");
    const match = href?.match(
      /^data:image\/([^;,]+)(?:;charset=[^;,]+)?(;base64)?,(.*)$/is,
    );
    if (!match) return;
    const [x, y, width, height] = this.getBoundingBox(context);
    if (!width || !height) return;
    const pdf = context.pdf;
    pdf.setCurrentTransformationMatrix(context.transform);
    if (match[1].toLowerCase() === "svg+xml") {
      const xml = match[2]
        ? decoder.decode(Uint8Array.fromBase64(match[3]))
        : decodeURIComponent(match[3]);
      const root = new DOMParser().parseFromString(
        xml,
        "image/svg+xml",
      ).documentElement;
      root.setAttribute("x", String(x));
      root.setAttribute("y", String(y));
      root.setAttribute("width", String(width));
      root.setAttribute("height", String(height));
      const ids = Object.create(null);
      const nested = context.clone({ transform: pdf.unitMatrix });
      nested.refsHandler = new ReferencesHandler(ids);
      nested.styleSheets = new StyleSheets(root);
      await parse(root, ids).render(nested);
    } else if (match[2]) {
      const bytes = Uint8Array.fromBase64(match[3]);
      const image = pdf.getImageProperties(bytes);
      pdf.setCurrentTransformationMatrix(
        computeViewBoxTransform(
          this.element,
          [0, 0, image.width, image.height],
          x,
          y,
          width,
          height,
          context,
        ),
      );
      pdf.addImage(bytes, {
        x: 0,
        y: 0,
        width: image.width,
        height: image.height,
      });
    }
  }

  protected getBoundingBoxCore(context: Context) {
    return defaultBoundingBox(this.element, context);
  }

  computeNodeTransformCore(context: Context) {
    return context.pdf.unitMatrix;
  }

  isVisible(parentVisible: boolean, context: Context) {
    return svgNodeIsVisible(this, parentVisible, context);
  }
}
