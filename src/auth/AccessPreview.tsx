// Imported exclusively from the synthetic demo. No Clerk, database, storage or email delivery.
import { useState } from "react";
import { Button, Icon } from "../ui";
import { FormIntro, FormSurface } from "../patterns/Form";
import { AccessForm, type InitialState } from "./AccessForm";
import { AccessFrame } from "./AccessFrame";
import { problem, type EmailCodeClient, type Intent } from "./emailCode";

const previewDelay = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 550));

export function AccessPreview({
  mode,
  full = false,
}: {
  mode: string;
  full?: boolean;
}) {
  const [intent, setIntent] = useState<Intent>(
    mode === "Sign up" ? "sign-up" : "sign-in",
  );
  const [email, setEmail] = useState("student@example.com");
  const [done, setDone] = useState(mode === "Verified");

  const client: EmailCodeClient = {
    send: previewDelay,
    resend: previewDelay,
    async verify(code) {
      await previewDelay();
      if (code !== "123456") throw { code: "form_code_incorrect" };
      setDone(true);
    },
  };

  const initial: InitialState = {
    stage: ["Code", "Incorrect", "Expired"].includes(mode) ? "code" : "email",
    pending: mode === "Sending" ? "send" : undefined,
    error:
      mode === "Incorrect"
        ? problem({ code: "form_code_incorrect" }, "verify")
        : mode === "Expired"
          ? problem({ code: "verification_expired" }, "verify")
          : undefined,
  };
  const content = done ? (
    <div className="access-form">
      <FormSurface>
        <FormIntro level={full ? 1 : 3} title="Preview complete">
          {intent === "sign-up"
            ? "A new student would start Personal information."
            : "A returning student would continue setup or open their profile."}
        </FormIntro>
        <Button size="lg" onClick={() => setDone(false)}>
          Try again
        </Button>
      </FormSurface>
    </div>
  ) : (
    <AccessForm
      key={intent}
      intent={intent}
      client={client}
      preview={full ? "page" : "gallery"}
      initial={initial}
      email={email}
      changeEmail={setEmail}
      switchMode={setIntent}
    />
  );

  if (full)
    return (
      <AccessFrame
        intent={intent}
        home="#/student/gallery/access"
        notice={<span>Preview only · No email sent · Code 123456</span>}
      >
        {content}
      </AccessFrame>
    );

  return (
    <div className="grid gap-5">
      {content}
      <a
        className="inline-flex items-center justify-center gap-1 text-sm font-medium"
        href={"#/student/gallery/access-" + intent}
      >
        Full screen preview <Icon name="arrow-up-right" size={16} />
      </a>
    </div>
  );
}
