export function TesterBanner({ tester }: { tester: boolean }) {
  return tester ? (
    <div className="tester-banner" role="status">
      Tester account
    </div>
  ) : null;
}
