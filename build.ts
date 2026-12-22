import { readFileSync, writeFileSync } from "node:fs";
import { build } from "vite";

await build({
  configFile: false,
  build: {
    target: "es2022",
    minify: false,
    sourcemap: true,
    lib: { entry: "src/svg2pdf.ts", formats: ["es"], fileName: () => "svg2pdf.js" },
  },
});
writeFileSync("dist/LICENSE.txt", [".", "node_modules/svgpath", "node_modules/specificity"]
  .map(dir => readFileSync(`${dir}/LICENSE`, "utf8")).join("\n"));
