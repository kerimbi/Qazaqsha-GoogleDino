/** Normalized vector silhouettes (viewBox units) for canvas Path2D rendering */

export const WARRIOR_VIEW = { w: 120, h: 72 };

/** Kazakh warrior on horseback — smooth side-view silhouette */
export const WARRIOR_PATH = new Path2D(
  "M 10 56 " +
    "C 8 48 14 42 22 40 " +
    "C 30 36 42 34 54 36 " +
    "C 66 34 78 38 86 44 " +
    "C 92 48 94 52 90 56 " +
    "L 82 56 L 80 50 L 72 52 L 70 56 L 62 52 L 60 56 L 52 52 L 50 56 L 42 52 L 40 56 L 32 52 L 30 56 L 22 52 L 20 56 L 10 56 Z " +
    "M 54 36 " +
    "C 56 28 62 20 70 16 " +
    "C 74 12 80 12 82 16 " +
    "C 86 14 88 18 86 22 " +
    "C 88 26 84 30 78 32 " +
    "C 72 36 64 38 58 38 " +
    "C 55 38 54 36 54 36 Z " +
    "M 74 14 L 76 5 L 82 3 L 88 5 L 86 14 Z " +
    "M 84 20 L 118 8 L 116 10 L 82 22 Z"
);

export const YURT_VIEW = { w: 64, h: 52 };

/** Traditional Kazakh yurt — dome silhouette with door */
export const YURT_PATH = new Path2D(
  "M 5 48 L 5 28 Q 32 6 59 28 L 59 48 Z " +
    "M 24 48 L 24 37 Q 32 31 40 37 L 40 48 Z"
);

export const ROCK_VIEW = { w: 40, h: 28 };

export const ROCK_PATH = new Path2D(
  "M 3 25 Q 10 6 22 5 Q 36 4 39 20 Q 40 27 35 28 L 3 28 Z"
);

export function drawSilhouette(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  viewW: number,
  viewH: number,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string
) {
  ctx.save();
  ctx.translate(x, y + h);
  ctx.scale(w / viewW, -h / viewH);
  ctx.fillStyle = fill;
  ctx.fill(path);
  ctx.restore();
}
