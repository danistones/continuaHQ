import { defineApp } from "convex/server";
import { v } from "convex/values";

export default defineApp({
  env: {
    CLERK_JWT_ISSUER_DOMAIN: v.string(),
    STUDENT_EMAIL_MODE: v.optional(v.string()),
    STUDENT_EMAIL_TEST_TO: v.optional(v.string()),
    STAFF_EMAIL_FROM: v.optional(v.string()),
    STAFF_EMAIL_TEST_TO: v.optional(v.string()),
    STUDENT_EMAIL_FROM: v.optional(v.string()),
    RESEND_API_KEY: v.optional(v.string()),
    CONTINUA_OWNER_CODE_HASH: v.optional(v.string()),
    REDUCTO_CLEANUP_KEY: v.optional(v.string()),
    CLERK_WEBHOOK_SIGNING_SECRET: v.optional(v.string()),
    CLERK_INSTANCE_ID: v.optional(v.string()),
    CLERK_SECRET_KEY: v.optional(v.string()),
  },
});
