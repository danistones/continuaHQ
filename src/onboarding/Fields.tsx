import { useRef } from "react";
import { Checkbox, Icon, Input, Tile } from "../ui";
import {
  blankAddress,
  schools,
  pathways,
  type Draft,
} from "../../convex/setup";

export function Personal({
  data,
  change,
}: {
  data: Draft;
  change: (update: Partial<Draft>) => void;
}) {
  const physical = useRef(data.physical ?? blankAddress());
  const address = (key: "mailing" | "physical") => {
    const value = data[key]!;
    const field = (
      id: keyof typeof value,
      label: string,
      auto: string,
      span = "",
    ) => (
      <Input
        id={key + "-" + id}
        label={label}
        required
        className={span}
        maxLength={160}
        autoComplete={"section-" + key + " " + auto}
        value={value[id]}
        onChange={(e) => change({ [key]: { ...value, [id]: e.target.value } })}
      />
    );
    return (
      <div className="setup-part">
        <h2>{key === "mailing" ? "Mailing" : "Physical"} address</h2>
        <div className="setup-address">
          {field(
            "street",
            "Street address, apartment or unit",
            "street-address",
            "setup-full",
          )}
          {field("city", "City", "address-level2", "setup-city")}
          {field("state", "State", "address-level1")}
          {field("zip", "ZIP code", "postal-code")}
        </div>
      </div>
    );
  };
  const bind = (
    key: "givenName" | "familyName" | "preferredName" | "phone" | "dateOfBirth",
  ) => ({
    value: data[key],
    maxLength: 160,
    required: key !== "preferredName",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      change({ [key]: e.target.value }),
  });
  return (
    <>
      <p className="setup-hint">
        Use fictional details for testing. Your legal name should match your
        transcripts.
      </p>
      <div className="setup-names">
        <Input
          label="Legal first name"
          autoComplete="given-name"
          {...bind("givenName")}
        />
        <Input
          label="Legal last name"
          autoComplete="family-name"
          {...bind("familyName")}
        />
        <Input
          label="Preferred first name"
          autoComplete="nickname"
          placeholder="Optional"
          {...bind("preferredName")}
        />
      </div>
      <div className="setup-pair">
        <Input
          label="Phone number"
          type="tel"
          autoComplete="tel"
          placeholder="(000) 000-0000"
          {...bind("phone")}
          maxLength={32}
        />
        <Input
          label="Date of birth"
          type="date"
          autoComplete="bday"
          {...bind("dateOfBirth")}
        />
      </div>
      {address("mailing")}
      <div className="mt-4">
        <Checkbox
          label="My physical address is the same as my mailing address"
          checked={data.physical === null}
          onCheckedChange={(same) => {
            if (data.physical) physical.current = data.physical;
            change({ physical: same ? null : physical.current });
          }}
        />
      </div>
      {data.physical && address("physical")}
    </>
  );
}

export function Interests({
  kind,
  data,
  change,
}: {
  kind: "schools" | "pathways";
  data: Draft;
  change: (update: Partial<Draft>) => void;
}) {
  const list = kind === "schools" ? schools : pathways;
  const selected = data[kind];
  return (
    <>
      <p className="setup-hint">
        {kind === "schools"
          ? "Choose any schools you’re considering. These sample schools are for testing only."
          : "Select one or both pathways. You can match them to individual schools later."}
      </p>
      <div className={kind === "schools" ? "setup-pair" : "setup-list"}>
        {list.map((item) => {
          const checked = selected.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className="setup-option"
              aria-pressed={checked}
              onClick={() =>
                change({
                  [kind]: checked
                    ? selected.filter((id) => id !== item.id)
                    : [...selected, item.id],
                })
              }
            >
              <Tile
                icon={
                  kind === "schools"
                    ? "BuildingBankBulk"
                    : item.id === "adn"
                      ? "BookBulk"
                      : "Stack2"
                }
              />
              <span className="grow">
                <strong>{item.name}</strong>
                {"description" in item && (
                  <small>{String(item.description)}</small>
                )}
              </span>
              <span className="setup-check">
                {checked && <Icon name="check" size={15} />}
              </span>
            </button>
          );
        })}
      </div>
      <p className="setup-hint" role="status">
        {selected.length} selected
      </p>
    </>
  );
}
