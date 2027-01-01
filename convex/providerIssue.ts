import { v, type Infer } from "convex/values";

// Never persist a provider response, a URL, an exception or document content.
export const providerIssue = v.union(
  v.literal("configuration"),
  v.literal("reference"),
  v.literal("unreadable"),
  v.literal("unauthorized"),
  v.literal("forbidden"),
  v.literal("not_found"),
  v.literal("rejected"),
  v.literal("receipt"),
  v.literal("temporary"),
);
export type ProviderIssue = Infer<typeof providerIssue>;
