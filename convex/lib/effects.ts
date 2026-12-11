/**
 * External side effects stay off unless CONTINUA_EXTERNAL_EFFECTS is exactly "on".
 * Invitation mail, verification mail, and every later provider call must check this.
 */
export function externalEffectsEnabled(): boolean {
  return process.env.CONTINUA_EXTERNAL_EFFECTS === "on";
}
