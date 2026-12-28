import { applicationDates } from "./window";
import {
  offerings,
  selectedPlans,
  type ProgramRules,
} from "../../convex/intake";
import { selectedSchools } from "../../convex/adnSchools";
import { useRef } from "react";
import { Button, Checkbox, Icon, Input, Select, Tile } from "../ui";
import {
  blankAddress,
  cleanText,
  displayPhone,
  formatZip,
  type Draft,
} from "../../convex/setup";

function OtherNames({
  names,
  update,
}: {
  names: NonNullable<Draft["otherNames"]>;
  update: (names: NonNullable<Draft["otherNames"]>) => void;
}) {
  const add = useRef<HTMLDivElement>(null);
  function edit(index: number, key: "firstName" | "lastName", value: string) {
    update(
      names.map((name, i) => (i === index ? { ...name, [key]: value } : name)),
    );
  }
  return (
    <div className="other-names" role="group" aria-label="Other names used">
      <div className="other-heading">
        <div>
          <strong>Other names used</strong>
          <small>
            Optional. Add former names or spellings shown on your documents.
          </small>
        </div>
        <div ref={add}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            leading={<Icon name="plus" size={15} />}
            onClick={() => {
              update([...names, { firstName: "", lastName: "" }]);
              requestAnimationFrame(() =>
                document.getElementById("other-first-" + names.length)?.focus(),
              );
            }}
          >
            Add name
          </Button>
        </div>
      </div>
      {names.map((name, i) => (
        <div
          className="other-row"
          role="group"
          aria-label={"Other name " + (i + 1)}
          key={i}
        >
          <Input
            id={"other-first-" + i}
            label="First name"
            autoComplete="off"
            maxLength={160}
            value={name.firstName}
            onChange={(e) => edit(i, "firstName", e.target.value)}
          />
          <Input
            id={"other-last-" + i}
            label="Last name"
            autoComplete="off"
            maxLength={160}
            value={name.lastName}
            onChange={(e) => edit(i, "lastName", e.target.value)}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={"Remove other name " + (i + 1)}
            onClick={() => {
              update(names.filter((_, index) => i !== index));
              add.current?.querySelector("button")?.focus();
            }}
          >
            <Icon name="Trash" size={17} />
          </Button>
        </div>
      ))}
    </div>
  );
}

export function Personal({
  data,
  email,
  editing,
  locked,
  change,
}: {
  data: Draft;
  editing: boolean;
  locked?: Pick<Draft, "documentConsent" | "contactConsent">;
  email?: string;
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
        required={id !== "unit"}
        placeholder={
          id === "unit" ? "Optional" : id === "state" ? "CA" : undefined
        }
        className={span}
        maxLength={id === "state" ? 2 : id === "zip" ? 10 : 160}
        autoComplete={"section-" + key + " " + auto}
        value={value[id] ?? ""}
        onBlur={(e) => {
          const cleaned =
            id === "zip"
              ? formatZip(e.target.value)
              : cleanText(e.target.value);
          if (cleaned !== e.target.value)
            change({ [key]: { ...value, [id]: cleaned } });
        }}
        onChange={(e) =>
          change({
            [key]: {
              ...value,
              [id]:
                id === "state" ? e.target.value.toUpperCase() : e.target.value,
            },
          })
        }
      />
    );
    return (
      <div className="setup-part">
        <h2>{key === "mailing" ? "Mailing" : "Physical"} address</h2>
        <div className="setup-address">
          {field("street", "Street address", "address-line1", "setup-street")}
          {field("unit", "Apt, suite or unit", "address-line2", "setup-unit")}
          {field("city", "City", "address-level2", "setup-city")}
          {field("state", "State", "address-level1")}
          {field("zip", "ZIP code", "postal-code")}
        </div>
      </div>
    );
  };
  const bind = (
    key:
      "firstName" | "lastName" | "preferredFirstName" | "phone" | "dateOfBirth",
  ) => ({
    value: data[key],
    maxLength: 160,
    required: key !== "preferredFirstName",
    onBlur: (event: React.FocusEvent<HTMLInputElement>) => {
      const value = event.target.value;
      const cleaned = key === "phone" ? displayPhone(value) : cleanText(value);
      if (cleaned !== value) change({ [key]: cleaned });
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      change({ [key]: e.target.value }),
  });
  return (
    <>
      <p className="setup-hint">
        Use fictional details for testing. We check your documents against your
        legal name, preferred first name with your legal last name, and any
        other names you add.
      </p>
      <div className="setup-names">
        <Input
          label="Legal first name"
          autoComplete="given-name"
          {...bind("firstName")}
        />
        <Input
          label="Legal last name"
          autoComplete="family-name"
          {...bind("lastName")}
        />
        <Input
          label="Preferred first name"
          autoComplete="nickname"
          placeholder="Optional"
          {...bind("preferredFirstName")}
        />
      </div>
      <OtherNames
        names={data.otherNames ?? []}
        update={(otherNames) => change({ otherNames })}
      />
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
      {email && (
        <Input label="Verified email" readOnly type="email" value={email} />
      )}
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
      <div className="setup-part setup-consent">
        <h2>Contact permission{!editing && " (required)"}</h2>
        <Checkbox
          label="I agree that Continua may contact me by email or phone about my student account and applications."
          disabled={!!locked?.contactConsent}
          checked={data.contactConsent}
          onCheckedChange={(contactConsent) => change({ contactConsent })}
        />
        <h2 className="mt-4">Document processing{!editing && " (required)"}</h2>
        <Checkbox
          label="I authorize Continua to store my documents and send each new PDF to Reducto to read and check my records."
          disabled={!!locked?.documentConsent}
          checked={!!data.documentConsent}
          onCheckedChange={(documentConsent) => change({ documentConsent })}
        />
        <small>
          Upload only your own files. Reducto receives the entire PDF, including
          personal details, and may retain a copy even if a check fails or you
          delete it here. Continua can’t delete that copy through Reducto’s API.
        </small>
        {locked ? (
          <small>
            These permissions are required while you have pathways with full
            access. Remove those pathways before changing permissions.
          </small>
        ) : (
          editing && (
            <small>
              Clearing document permission and saving stops future uploads and
              ends program access to your record.
            </small>
          )
        )}
      </div>
    </>
  );
}

export function Pathways({
  data,
  change,
  rules,
}: {
  rules: ProgramRules;
  data: Draft;
  change: (update: Partial<Draft>) => void;
}) {
  const selected = data.pathways;
  return (
    <>
      <p className="setup-hint">
        Choose a pathway and the term you want to start. You can change them
        later.
      </p>
      {!data.schools.length && (
        <p className="setup-info">Choose a college first.</p>
      )}
      {selectedSchools(data.schools).map((school) => (
        <section className="setup-part" key={school.id}>
          <h2>{school.name}</h2>
          <div className="setup-list">
            {selectedPlans(
              {
                schools: [school.id],
                pathways: offerings([school.id]).map((p) => p.id),
              },
              rules,
            ).map((item) => {
              const checked = selected.includes(item.id);
              const terms = item.cohorts ?? [];
              const term = data.cohorts?.find(
                (c) => c.program === item.id,
              )?.name;
              const active = terms.find((w) => w.name === term);
              const closed = term && item.cohort === term && !active;
              const other = (data.cohorts ?? []).filter(
                (c) => c.program !== item.id,
              );
              function choose(name?: string) {
                return name ? [...other, { program: item.id, name }] : other;
              }
              return (
                <div key={item.id} className="setup-pathway">
                  <button
                    disabled={item.unavailable}
                    type="button"
                    className="setup-option"
                    aria-pressed={checked}
                    onClick={() =>
                      change({
                        cohorts: choose(
                          !checked && terms.length === 1
                            ? terms[0].name
                            : undefined,
                        ),
                        pathways: checked
                          ? selected.filter((id) => id !== item.id)
                          : [...selected, item.id],
                      })
                    }
                  >
                    <Tile
                      icon={item.id.endsWith(":adn") ? "BookBulk" : "Stack2"}
                    />
                    <span className="grow">
                      <strong>{item.name}</strong>
                      <small>
                        {item.unavailable
                          ? "Unavailable"
                          : item.method === "unconfirmed"
                            ? "ADN listed · program details pending"
                            : item.description}
                      </small>
                      {!checked && terms.length === 1 && (
                        <small>{applicationDates(terms[0])}</small>
                      )}
                      {!checked && terms.length > 1 && (
                        <small>{terms.length} cohorts available</small>
                      )}
                    </span>
                    <span className="setup-check">
                      {checked && <Icon name="check" size={15} />}
                    </span>
                  </button>
                  {checked && (
                    <div className="setup-cohort">
                      {terms.length || term ? (
                        <>
                          <span className="font-medium">Entry cohort</span>
                          <Select
                            ariaLabel={
                              "Entry cohort for " +
                              item.name +
                              " at " +
                              school.name
                            }
                            className="setup-term"
                            value={term ?? ""}
                            options={[
                              ...(!active
                                ? [
                                    {
                                      value: term ?? "",
                                      label: term
                                        ? term +
                                          (closed
                                            ? " · Closed"
                                            : " · Unavailable")
                                        : "Choose a cohort",
                                    },
                                  ]
                                : []),
                              ...terms.map((w) => ({
                                value: w.name,
                                label: w.name,
                              })),
                            ]}
                            onValueChange={(value) =>
                              change({ cohorts: choose(value) })
                            }
                          />
                          <small role="status">
                            {active
                              ? applicationDates({ ...active, name: "" })
                              : closed
                                ? "Applications have closed."
                                : term
                                  ? "Choose another cohort or remove this pathway."
                                  : "Select a term to see application dates."}
                          </small>
                        </>
                      ) : (
                        <small>
                          New cohort dates haven’t been published yet.
                        </small>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <p className="setup-hint" role="status">
        {selected.length} selected
      </p>
      {data.documentConsent ? (
        <p className="setup-hint">
          <strong>Automatic program access.</strong> After setup, staff in newly
          selected programs can see your term, coursework, corrections, points
          and sensitive document details as they change. Admissions staff can
          also view your email, phone, mailing address and program PDFs,
          including future uploads and replacements. Full read-only access is
          required while the pathway is selected. Removing it ends live access.
        </p>
      ) : (
        <p className="setup-hint">
          Record sharing is off while document permission is withdrawn.
        </p>
      )}
    </>
  );
}
