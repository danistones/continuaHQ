import { useState } from "react";
import { useClerk } from "@clerk/react";
import { useAction, useMutation, useQuery } from "convex/react";
import type { Id } from "../../convex/_generated/dataModel";
import { api } from "../../convex/_generated/api";
import { authOrigin } from "../authTarget";
import { Button, Skeleton } from "../ui";
import { Workspace } from "./Workspace";

export function OwnerPortal({ ownStudent = false }: { ownStudent?: boolean }) {
  const { signOut, user } = useClerk();
  const [selected, choose] = useState<string>(),
    [error, fail] = useState("");
  const [tab, switchTab] = useState("Staff");
  const dir = useQuery(api.admin.directory);
  const program =
    dir?.programs.find((p) => p.id === selected) ?? dir?.programs[0];
  const programId = program?.id;
  const data = useQuery(api.staff.board, programId ? { programId } : "skip");
  const setup = useMutation(api.admin.setupPilot),
    invite = useAction(api.admin.invite),
    cancel = useAction(api.admin.cancel),
    manage = useMutation(api.admin.manage);
  const saveRules = useMutation(api.staff.saveRules),
    saveCohort = useMutation(api.staff.saveCohort),
    updateCheck = useMutation(api.staff.updateCheck),
    confirm = useMutation(api.staff.confirmRules);
  const lbcc = dir?.programs.filter(
    (p) => p.schoolCode === "long-beach-city-college",
  );
  const incomplete =
    lbcc?.some((p) => p.code === "adn") &&
    !lbcc.some((p) => p.code === "lvn-rn");
  const tools = (
    <>
      {incomplete && (
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            void setup({}).catch(() =>
              fail("Check whether LVN to RN is inactive."),
            )
          }
        >
          Add LBCC LVN to RN
        </Button>
      )}
      {ownStudent && (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => location.assign("/student/home")}
        >
          My student profile
        </Button>
      )}
      {error && <span role="alert">{error}</span>}
      <Button
        size="sm"
        variant="secondary"
        onClick={() =>
          void signOut({ redirectUrl: authOrigin + "/sign-in" }).catch(() =>
            fail("Unable to sign out. Try again."),
          )
        }
      >
        Sign out
      </Button>
    </>
  );
  if (!dir)
    return (
      <div className="p-8" role="status">
        Checking owner access…
        <Skeleton />
      </div>
    );
  if (!program || !programId)
    return (
      <main className="mx-auto max-w-lg p-8 space-y-5">
        <h1 className="text-2xl font-medium">Set up your first program</h1>
        <p>
          Start with Long Beach City College’s Nursing program and both
          pathways, Generic ADN and LVN to RN. Review the requirements and
          selection rules before inviting staff.
        </p>
        <Button
          onClick={() =>
            void setup({})
              .then(choose)
              .catch(() =>
                fail("Check the program and college setup before retrying."),
              )
          }
        >
          Set up LBCC Nursing
        </Button>{" "}
        {tools}
      </main>
    );
  if (!data || data.me !== "owner" || data.programId !== programId)
    return (
      <div role="status" className="p-8">
        Loading program…
        <Skeleton />
      </div>
    );
  return (
    <Workspace
      data={data}
      startTab={tab}
      rememberTab={switchTab}
      ownerName={user?.fullName || "Continua owner"}
      school={program.school}
      tools={tools}
      rows={[]}
      choose={choose}
      programs={dir.programs.map((p) => ({
        value: p.id,
        label: p.name,
        school: p.school,
        institutionId: p.institutionId,
        department: p.department,
      }))}
      directory={{
        ...dir,
        invite: (a) =>
          invite({
            ...a,
            pathwayIds: a.pathwayIds as Id<"programs">[],
            programId: a.programId as Id<"programs">,
          }),
        cancel: (id) => cancel({ id: id as Id<"staffInvitations"> }),
        manage: (a) =>
          manage({
            ...a,
            id: a.id as Id<"programMemberships">,
            programId: a.programId as Id<"programs">,
          }),
      }}
      commands={{
        saveRules: (a) => saveRules({ ...a, programId }),
        saveCohort: (a) => saveCohort({ ...a, programId }),
        updateCheck: (a) => updateCheck({ ...a, programId }),
        confirmRules: (revision) => confirm({ programId, revision }),
      }}
    />
  );
}
