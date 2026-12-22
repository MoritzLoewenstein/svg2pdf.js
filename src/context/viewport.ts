export class Viewport {
  constructor(
    public width: number,
    public height: number,
  ) {}

  length(value: string, axis: "width" | "height" | "radius"): number {
    const n = parseFloat(value);
    if (!value.endsWith("%")) return n;
    const extent =
      axis === "radius"
        ? Math.hypot(this.width, this.height) / Math.SQRT2
        : this[axis];
    return (n * extent) / 100;
  }
}
