import { useUser } from "@clerk/react";
import { useEffect, useRef, useState } from "react";
import { Button, Dialog, Icon, Tooltip } from "../ui";

// Show the exact square that will be saved. Re-encoding leaves the original
// filename, metadata and full-size image on the student's device.
async function prepare(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new RangeError("Choose a JPG, PNG or WebP image.");
  if (file.size > 10 * 1024 * 1024)
    throw new RangeError("Choose an image smaller than 10 MB.");
  const image = await createImageBitmap(file);
  try {
    const edge = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(edge, 512);
    const ctx = canvas.getContext("2d");
    if (!ctx || !edge) throw new Error();
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      (image.width - edge) / 2,
      (image.height - edge) / 2,
      edge,
      edge,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9),
    );
    if (!blob) throw new Error();
    return new File([blob], "profile.jpg", { type: "image/jpeg" });
  } finally {
    image.close();
  }
}

export function ProfilePhoto({ initials }: { initials: string }) {
  const { user } = useUser();
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<"Reading" | "Saving" | null>(null);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  const [failed, setFailed] = useState<string>();
  const url = user?.hasImage ? user.imageUrl : undefined;
  const current = url === failed ? undefined : url;
  const action = url ? "Change profile photo" : "Upload profile photo";
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview.url);
    },
    [preview],
  );
  function close() {
    setOpen(false);
    setPreview(undefined);
    setError("");
    trigger.current?.focus();
  }
  async function choose(file?: File) {
    if (!file || busy) return;
    setOpen(true);
    setPreview(undefined);
    setError("");
    setBusy("Reading");
    try {
      const image = await prepare(file);
      setPreview({ file: image, url: URL.createObjectURL(image) });
    } catch (err) {
      setError(
        err instanceof RangeError
          ? err.message
          : "We couldn’t read that image. Choose another photo.",
      );
    } finally {
      setBusy(null);
    }
  }
  async function save(file: File | null) {
    if (!user || busy) return;
    setBusy("Saving");
    setError("");
    try {
      await user.setProfileImage({ file });
      setFailed(undefined);
      close();
    } catch {
      setError("Your photo couldn’t be updated. Please try again.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      <Tooltip content={action} side="bottom">
        <button
          type="button"
          className="setup-avatar"
          ref={trigger}
          aria-label={action}
          disabled={!user || !!busy}
          onClick={() => (url ? setOpen(true) : input.current?.click())}
        >
          {current ? (
            <img alt="" src={current} onError={() => setFailed(current)} />
          ) : (
            initials
          )}
          <span aria-hidden="true">
            <Icon name={url ? "Edit" : "plus"} size={13} />
          </span>
        </button>
      </Tooltip>
      <input
        hidden
        ref={input}
        type="file"
        aria-label="Choose profile photo"
        accept="image/jpeg,image/png,image/webp"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          void choose(file);
        }}
      />
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value && !busy) close();
        }}
        title="Profile photo"
        description="JPG, PNG or WebP up to 10 MB. Anyone with the saved image link can view it."
        footer={
          <>
            <Button variant="ghost" disabled={!!busy} onClick={close}>
              Cancel
            </Button>
            {preview && (
              <Button disabled={!!busy} onClick={() => save(preview.file)}>
                Save photo
              </Button>
            )}
          </>
        }
      >
        <div className="profile-photo-options">
          {preview || current ? (
            <img alt="Profile photo preview" src={preview?.url ?? current} />
          ) : (
            <span className="setup-avatar">{initials}</span>
          )}
          {busy && <p role="status">{busy} photo…</p>}
          {error && (
            <p className="text-fu-negative-text" role="alert">
              {error}
            </p>
          )}
          <Button
            disabled={!!busy}
            variant="secondary"
            leading={<Icon name="image" size={17} />}
            onClick={() => input.current?.click()}
          >
            {preview ? "Choose another photo" : "Choose photo"}
          </Button>
          {url && !preview && (
            <Button
              disabled={!!busy}
              variant="ghost"
              className="text-fu-negative-text"
              onClick={() => save(null)}
            >
              Remove photo
            </Button>
          )}
        </div>
      </Dialog>
    </>
  );
}
