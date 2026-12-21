import type { Intent } from "./emailCode";
import "./coastal-motion.css";

// Coordinates are in the paintings' original 1942 × 809 space. The terrace
// looks down on a different stretch of water from the hospital path.
const highlights = {
  "sign-in": [
    [1118, 646],
    [1204, 650],
    [1140, 658],
    [1074, 667],
    [1185, 670],
    [1110, 682],
    [1160, 691],
    [1035, 687],
    [1134, 701],
  ],
  "sign-up": [
    [1120, 619],
    [1198, 629],
    [1164, 642],
    [1040, 643],
    [1095, 658],
    [961, 658],
    [1140, 652],
    [965, 685],
    [1046, 679],
  ],
};

function Bay({ intent }: { intent: Intent }) {
  return (
    <g fill="white">
      {highlights[intent].map(([x, y], i) => (
        <g
          key={x}
          transform={`translate(${x} ${y}) scale(${0.68 + (i % 4) * 0.12})`}
        >
          <g
            className="bay-light"
            style={{
              animationDelay: `-${i * 1.79 + 0.72}s`,
              animationDuration: `${3.6 + (i % 5) * 0.41}s`,
            }}
          >
            <ellipse rx="12" ry="3" opacity=".45" />
            <path d="M-20 0Q-7-1 -4-1Q0-3 5-1L20 0Q5 2-4 1Z M-18 6l9-1 6 1-7 1Z M6-5l5-1 8 1-8 1Z" />
            <circle cx="-23" cy="-2" r="1.6" />
            <circle cx="14" cy="4" r="1.25" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Coffee() {
  return (
    <g className="coffee-steam" fill="none" strokeLinecap="round">
      <path d="M1332 537c22-32-33-36-5-78s-1-38-2-57" />
      <path d="M1359 538c-24-38 25-45 3-79s-1-44 6-55" />
    </g>
  );
}

function Jacaranda() {
  return (
    <g fill="#5373d6">
      <g transform="translate(254 171)">
        <path className="jacaranda-petal" d="M-8 2Q-7-7 1-3L8 0Q1 5-4 3Z" />
      </g>
      <g transform="translate(141 210)">
        <path
          className="jacaranda-petal"
          style={{ animationDelay: "-9s" }}
          d="M-6 1Q-5-6 2-2L6 1Q-1 5-6 1Z"
        />
      </g>
    </g>
  );
}

export function CoastalMotion({ intent }: { intent: Intent }) {
  return (
    <div className="coastal-motion" aria-hidden="true">
      <svg
        viewBox="0 0 1942 809"
        preserveAspectRatio="xMidYMax slice"
        focusable="false"
      >
        <Bay intent={intent} />
        {intent === "sign-up" ? <Coffee /> : <Jacaranda />}
      </svg>
    </div>
  );
}
