import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

function newId(prefix: string): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return `${prefix}-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

/** Records a simulated guide call. No live model is invoked. */
export async function recordSimulatedGuideUsage(
  ctx: MutationCtx,
  input: {
    actorUserId: Id<"users">;
    beneficiaryUserId: Id<"users">;
    featureId: string;
    inputText: string;
    outputText: string;
  },
): Promise<{ operationId: string; attemptId: string }> {
  const operationId = newId("op");
  const attemptId = newId("att");
  const createdAt = Date.now();
  await ctx.db.insert("usageEvents", {
    operationId,
    attemptId,
    actorUserId: input.actorUserId,
    beneficiaryUserId: input.beneficiaryUserId,
    featureId: input.featureId,
    agentId: "A01",
    provider: "simulated",
    operationType: "model.simulated",
    inputUnits: input.inputText.length,
    outputUnits: input.outputText.length,
    costStatus: "simulated",
    costMicros: 0,
    createdAt,
  });
  await ctx.db.insert("usageLedger", {
    operationId,
    attemptId,
    actorUserId: input.actorUserId,
    beneficiaryUserId: input.beneficiaryUserId,
    featureId: input.featureId,
    provider: "simulated",
    allocation: "beneficiary",
    costStatus: "simulated",
    costMicros: 0,
    createdAt,
  });
  return { operationId, attemptId };
}
