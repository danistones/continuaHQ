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
  if (!receipts.length) return null;
  const entry = (r: Receipt) => (
    <span key={r.code} className="ct-id" data-private="">
      <span>Session code</span> <strong>{r.code}</strong>
      <span>
        {sessionDay(r.date)}
        {showProgram && r.program ? " · " + r.program : ""}
      </span>
    </span>
  );
  return (
    <>
      {entry(receipts[0])}
      {receipts.length > 1 && (
        <details className="ct-receipts">
          <summary>Previous sessions ({receipts.length - 1})</summary>
          {receipts.slice(1).map(entry)}
        </details>
      )}
    </>
  );
}
export function ContinuaId({ value }: { value?: string }) {
  return value ? (
    <span data-private="" className="ct-id">
      <span>Continua ID</span> <strong>{value}</strong>
    </span>
  ) : null;
}
