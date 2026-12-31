// Decorative campus engraving drawn in the page's ink color. No remote images or trackers.
export function Campus() {
  const repeat = (n: number) => Array.from({ length: n }, (_, i) => i);
  const palm = (x: number, y: number, z: number) => (
    <g transform={"translate(" + x + " " + y + ") scale(" + z + ")"}>
      <path d="M-2 0 Q7 103 -13 226 H-5 Q10 96 2 0Z" fill="currentColor" />
      {[-88, -65, -47, -24, 8, 38, 59, 83].map((angle, i) => (
        <g
          key={angle}
          transform={
            "rotate(" + angle + ") scale(" + (i % 2 ? 0.91 : 1.05) + ")"
          }
        >
          <path d="M0 0 Q-2 -51 50 -56 Q9 -54 0 0" fill="currentColor" />
          {repeat(20).map((j) => {
            const t = j / 20,
              a = 50 * t * t,
              b = -102 * t + 46 * t * t,
              l = 5 + 13 * Math.sin(t * 3.14);
            return (
              <path
                key={j}
                d={
                  "M" +
                  a +
                  " " +
                  b +
                  "q" +
                  (-2 + 9 * t) +
                  " " +
                  -l / 2 +
                  " " +
                  (-5 + 13 * t) +
                  " " +
                  -l * 0.73 +
                  "M" +
                  a +
                  " " +
                  b +
                  "q5 0 " +
                  l * 0.52 +
                  " " +
                  l * (0.25 + t)
                }
              />
            );
          })}
        </g>
      ))}
      <path
        d="M0 0Q-40 12-32 58Q-25 22 0 0Q28 17 25 50Q40 12 0 0Z"
        fill="currentColor"
      />
    </g>
  );
  return (
    <svg
      className="ci-campus"
      aria-hidden="true"
      viewBox="0 0 760 230"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinejoin="round"
    >
      <circle
        cx="471"
        cy="147"
        r="101"
        fill="currentColor"
        fillOpacity=".045"
        strokeOpacity=".34"
      />
      <path
        strokeOpacity=".7"
        d="M0 190L86 149L210 162L296 140L376 152M523 174L650 126L760 162 M260 68q11 -2 17 5q4 -9 14 -10M301 51q8 -1 13 4q6 -7 12 -8M221 89q6 0 10 4q6 -6 11 -7"
      />
      {palm(688, 85, 0.81)}
      {palm(120, 109, 0.76)}
      <g fill="var(--ci-paper)">
        <path d="M-10 228V158H775V228Z M-10 159L17 141H747L773 159Z" />
        {repeat(7).map((i) => (
          <path
            key={i}
            d={"M" + (17 - i * 4) + " " + (141 + i * 2.6) + "H" + (747 + i * 4)}
          />
        ))}
        {repeat(18).map((i) => (
          <g key={i} transform={"translate(" + (i * 44 - 17) + " 0)"}>
            <path d="M3 228V188A18 18 0 0 1 39 188V228M7 228V188A14 14 0 0 1 35 188V228 M0 163H44M0 188H9V192H0M35 188H44V192H35" />
            <path
              d="M10 228V191a11 11 0 0 1 22 0v37"
              fill="currentColor"
              fillOpacity=".08"
            />
          </g>
        ))}
        <path d="M375 228V123H535V228M368 126Q400 121 413 100H497Q513 119 542 126V132H368Z" />
        <path d="M412 228V75H498V228 M406 74V68H504V74ZM411 68L455 41L499 68ZM455 41V30" />
        {repeat(5).map((i) => (
          <path
            key={i}
            d={"M" + (415 + i * 7) + " " + (66 - i * 4) + "H" + (495 - i * 7)}
          />
        ))}
        <path d="M405 126H505V133H405Z M418 228V179A37 37 0 0 1 492 179V228 M424 228V179A31 31 0 0 1 486 179V228M432 228V181A23 23 0 0 1 478 181V228ZM455 159V228M434 181H476M412 198H498" />
        {repeat(3).map((i) => (
          <g key={i} transform={"translate(" + (419 + 25 * i) + " 0)"}>
            <path d="M1 118V93a10 10 0 0 1 20 0V118Z M5 118V94a6 6 0 0 1 12 0V118Z" />
            <path opacity=".46" d="M8 118V90M11 118V89M14 118V90" />
          </g>
        ))}
        {[384, 508].map((x) => (
          <g key={x} transform={"translate(" + x + " 0)"}>
            <path d="M0 222V156a9 9 0 0 1 18 0V222ZM4 222V156a5 5 0 0 1 10 0V222Z" />
          </g>
        ))}
      </g>
      {palm(63, 65, 1.04)}
      {palm(605, 63, 1.15)}
      <path d="M0 223H760M0 227H760" />
    </svg>
  );
}
