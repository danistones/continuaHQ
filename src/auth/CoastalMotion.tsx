import { useEffect, useRef } from "react";
import type { Intent } from "./emailCode";
import "./coastal-motion.css";

// Each scene paints just one small, transparent detail in the 1942 × 809
// illustration. Drawing never reads, shifts or resamples the background.
type Context = CanvasRenderingContext2D;
const { sin, exp, min, max } = Math;
const clamp = (n: number) => min(1, max(0, n));

function waves(ctx: Context) {
  const { width, height } = ctx.canvas;
  // Trace only open water, inside the beach and the foreground foliage.
  ctx.save();
  ctx.translate(-930, -630);
  ctx.filter = "blur(2px)";
  ctx.fill(
    new Path2D(
      "M940 693 Q963 674 1078 667 L1113 663 L1078 657 L1164 651 " +
        "L1140 635 L1324 635 L1315 659 L1272 672 L1260 700 " +
        "L1232 716 L1166 711 L1143 716 L1098 713 L1016 705 L959 698Z",
    ),
  );
  ctx.restore();
  const frame = ctx.getImageData(0, 0, width, height);
  ctx.clearRect(0, 0, width, height);
  const pixels = frame.data;
  const water = pixels.slice();

  return (t: number) => {
    for (let y = 0; y < height; y++) {
      // Distant wave fronts look more closely spaced toward the horizon.
      const depth = (y - 49) * (1.26 - y * 0.005);
      const weight = clamp((y - 6) / 42) * clamp((height - y) / 9);
      for (let x = 0; x < width; x++) {
        const i = (y * width + x) * 4;
        if (!water[i + 3]) continue;
        const u = x - 185;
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
          water[i + 3] * weight * (lit ? 0.68 * slope * slope : -0.29 * slope);
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}

function steam(ctx: Context) {
  const { width, height } = ctx.canvas;
  const frame = ctx.createImageData(width, height);
  const pixels = frame.data;
  return (t: number) => {
    pixels.fill(0);
    // Follow the vapor upward from the coffee. Lower layers move together,
    // then entrain cool air, curl apart, expand and disperse.
    for (let h = 0; h < height; h++) {
      const rise = h / height;
      const age = h / (27 + 11 * rise);
      const born = t - age;
      const drift =
        rise *
        (15 * sin(0.81 * t - 3 * rise) + 9 * sin(1.44 * born) + 18 * rise);
      const density = clamp(h / 14) * (1 - rise) ** 1.4;
      for (let stream = 0; stream < 3; stream++) {
        const phase = 1.9 * born + stream * 2.2;
        const swirl =
          sin(phase + 0.8 * sin(0.77 * t + stream)) +
          0.48 * sin(2.1 * phase + rise * 4);
        const center =
          width / 2 +
          (stream - 1) * (14 - 10 * rise) +
          drift +
          (2 + 13 * rise) * swirl;
        const widthAtHeight = 5.5 + 9 * rise + 2 * sin(phase + 0.9);
        const strength =
          density *
          (0.61 +
            0.27 * sin(1.28 * born + stream * 3) +
            0.12 * sin(phase * 2.3));
        for (let x = 0; x < width; x++) {
          const r = (x - center) / widthAtHeight;
          if (Math.abs(r) > 3) continue;
          const i = ((height - 1 - h) * width + x) * 4;
          pixels[i] = 144;
          pixels[i + 1] = 175;
          pixels[i + 2] = 203;
          pixels[i + 3] += 58 * strength * exp(-r * r);
        }
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}

const details = {
  "sign-in": { left: 930, top: 630, width: 398, height: 90, paint: waves },
  "sign-up": { left: 1268, top: 403, width: 158, height: 148, paint: steam },
};

export function CoastalMotion({ intent }: { intent: Intent }) {
  const node = useRef<HTMLCanvasElement>(null);
  const { left, top, width, height, paint } = details[intent];

  useEffect(() => {
    const ctx = node.current?.getContext("2d");
    if (!ctx) return;
    const draw = paint(ctx);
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
  }, [paint]);

  return (
    <div className="coastal-motion" aria-hidden="true">
      <div className="coastal-scene">
        <canvas
          ref={node}
          key={intent}
          width={width}
          height={height}
          style={{
            left: (left / 1942) * 100 + "%",
            top: (top / 809) * 100 + "%",
            width: (width / 1942) * 100 + "%",
          }}
        />
      </div>
    </div>
  );
}
