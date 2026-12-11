export function appUrl(path: string): string {
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3001";
  return `${origin.replace(/\/$/, "")}${path}`;
}
