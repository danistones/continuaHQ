import { useState } from "react";
import "./college.css";

export function CollegeIdentity({
  school,
  code,
  logo,
}: {
  school: string;
  code: string;
  logo?: string | null;
}) {
  const [failed, setFailed] = useState("");
  const source = logo || "/college-marks/" + code + ".png";
  const initials = school
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 4);
  return (
    <div className="ci-lockup">
      {failed !== source && /^[a-z0-9-]+$/.test(code) ? (
        <img
          key={source}
          data-custom={logo ? "true" : undefined}
          alt=""
          width={60}
          height={60}
          src={
            logo ||
            (code === "long-beach-city-college"
              ? "/college-marks/long-beach-city-college.png"
              : "/college-marks/" + code + ".png")
          }
          onError={() => setFailed(source)}
        />
      ) : (
        <strong aria-hidden="true">{initials}</strong>
      )}
      <span>{school}</span>
    </div>
  );
}
