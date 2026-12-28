import "./recordIdentity.css";
type Receipt = { date: string; code: string; program: string };
export function sessionDay(date: string) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function ReceiptCodes({
  receipts = [],
  showProgram = false,
}: {
  receipts?: Receipt[];
  showProgram?: boolean;
}) {
  // sessionReceipts orders by attendance date, then check-in time, newest first.
  const [latest] = receipts;
  if (!latest) return null;
  return (
    <span className="ct-id" data-private="">
      <span>Session code</span> <strong>{latest.code}</strong>
      <span>
        <time dateTime={latest.date}>{sessionDay(latest.date)}</time>
        {showProgram && latest.program ? " · " + latest.program : ""}
      </span>
    </span>
  );
}
export function ContinuaId({ value }: { value?: string }) {
  return value ? (
    <span data-private="" className="ct-id">
      <span>Continua ID</span> <strong>{value}</strong>
    </span>
  ) : null;
}
