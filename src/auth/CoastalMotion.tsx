import { useEffect, useRef } from "react";
import type { Intent } from "./emailCode";
import "./coastal-motion.css";

// Each scene paints just one small, transparent detail in the 1696 × 704
// illustration. Drawing never reads, shifts or resamples the background.
type Context = CanvasRenderingContext2D;
const { sin, min, max } = Math;
const clamp = (n: number) => min(1, max(0, n));

// Coordinates follow the original artwork. The gaps leave the students,
// sailboats, rocky shoreline and the courtyard columns completely still.
const water = {
  "sign-in": {
    left: 1020,
    top: 615,
    width: 360,
    height: 44,
    path:
      "M1028 622 H1197 L1201 652 H1100 L1057 648 Z " +
      "M1278 621 H1368 L1350 635 L1315 651 H1277 Z",
  },
  "sign-up": {
    left: 610,
    top: 443,
    width: 470,
    height: 124,
    path:
      "M618 449 H706 L712 474 H735 L730 449 H786 L790 461 H805 L801 449 " +
      "H965 L969 466 H991 L986 449 H1067 L1041 478 L1051 507 " +
      "L1019 514 L998 520 L970 524 L953 520 L940 530 L929 552 " +
      "L834 556 L803 532 L760 529 L722 537 L678 499 L631 483 Z",
  },
};

function waves(ctx: Context, area: (typeof water)[Intent]) {
  const { width, height } = ctx.canvas;
  ctx.save();
  ctx.translate(-area.left, -area.top);
  ctx.filter = "blur(2px)";
  ctx.fill(new Path2D(area.path));
  ctx.restore();
  const frame = ctx.getImageData(0, 0, width, height);
  ctx.clearRect(0, 0, width, height);
  const pixels = frame.data;
  const mask = pixels.slice();

  return (t: number) => {
    for (let y = 0; y < height; y++) {
      // Distant wave fronts look more closely spaced toward the horizon.
      const depth = (y - height / 2) * (1.6 - (0.5 * y) / height);
      const weight = clamp((y - 4) / (height * 0.4)) * clamp((height - y) / 9);
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (!mask[i + 3]) continue;
        const u = x - width / 2;
        // Wind ripples and longer swells travel toward shore at different
        // angles. Shade the two faces of the wave with the bay's own blues.
        const v = depth + u * u * 0.00024 + 0.8 * sin(0.043 * u - 0.52 * t);
        const slope =
          0.4 * sin(v * 0.61 - u * 0.042 - 1.35 * t) +
          0.28 * sin(v * 0.94 - u * 0.019 - 1.72 * t + 2.7) +
          0.2 * sin(v * 1.47 + u * 0.082 - 2.1 * t) +
          0.14 * sin(v * 1.82 - u * 0.147 - 2.38 * t + 1.5) +
          0.09 * sin(v * 2.33 + u * 0.21 - 2.71 * t);
        const lit = slope > 0;
        pixels[i] = lit ? 247 : 23;
        pixels[i + 1] = lit ? 253 : 102;
        pixels[i + 2] = lit ? 255 : 172;
        pixels[i + 3] =
          mask[i + 3] * weight * (lit ? 0.68 * slope * slope : -0.29 * slope);
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}

export function CoastalMotion({ intent }: { intent: Intent }) {
  const node = useRef<HTMLCanvasElement>(null);
  const area = water[intent];
  const { left, top, width, height } = area;

  useEffect(() => {
    const ctx = node.current?.getContext("2d");
    if (!ctx) return;
    const draw = waves(ctx, area);
    let request: number;
    let last = -Infinity;
    const tick = (now: number) => {
      if (now - last >= 1000 / 30 - 1) {
        draw(now / 1000);
        last = now;
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [area]);

  return (
    <div className="coastal-motion" aria-hidden="true">
      <div className="coastal-scene">
        <canvas
          ref={node}
          key={intent}
          width={width}
          height={height}
          style={{
            left: (left / 1696) * 100 + "%",
            top: (top / 704) * 100 + "%",
            width: (width / 1696) * 100 + "%",
          }}
        />
      </div>
    </div>
  );
}
