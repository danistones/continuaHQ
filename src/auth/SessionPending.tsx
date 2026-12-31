// The loader lives outside React in index.html. Exchanging pending branches
// in a single commit keeps the same animation, including across redirects.
export function SessionPending() {
  return <span hidden data-session-pending="" />;
}
