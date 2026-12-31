import { useState } from "react";
import "./college.css";

export function CollegeIdentity({
  school,
  code,
}: {
  school: string;
  code: string;
}) {
  const [failed, setFailed] = useState("");
  const initials = school
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 4);
  return (
    <div className="ci-lockup">
      {failed !== code && /^[a-z0-9-]+$/.test(code) ? (
        <img
          key={code}
          alt=""
          width={60}
          height={60}
          src={
            code === "long-beach-city-college"
              ? "/college-marks/long-beach-city-college.png"
              : "/college-marks/" + code + ".png"
          }
          onError={() => setFailed(code)}
        />
      ) : (
        <strong aria-hidden="true">{initials}</strong>
      )}
      <span>{school}</span>
    </div>
  );
}
