/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accounts from "../accounts.js";
import type * as auth from "../auth.js";
import type * as bootstrap from "../bootstrap.js";
import type * as catalog from "../catalog.js";
import type * as contracts from "../contracts.js";
import type * as invitations from "../invitations.js";
import type * as lib_access from "../lib/access.js";
import type * as lib_catalog from "../lib/catalog.js";
import type * as lib_effects from "../lib/effects.js";
import type * as lib_permissions from "../lib/permissions.js";
import type * as lib_profileCatalog from "../lib/profileCatalog.js";
import type * as lib_profileDisplay from "../lib/profileDisplay.js";
import type * as lib_roles from "../lib/roles.js";
import type * as profile from "../profile.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accounts: typeof accounts;
  auth: typeof auth;
  bootstrap: typeof bootstrap;
  catalog: typeof catalog;
  contracts: typeof contracts;
  invitations: typeof invitations;
  "lib/access": typeof lib_access;
  "lib/catalog": typeof lib_catalog;
  "lib/effects": typeof lib_effects;
  "lib/permissions": typeof lib_permissions;
  "lib/profileCatalog": typeof lib_profileCatalog;
  "lib/profileDisplay": typeof lib_profileDisplay;
  "lib/roles": typeof lib_roles;
  profile: typeof profile;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myFunctions.myQuery;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myFunctions.myInternalQuery;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  auth: import("@convex-dev/auth/_generated/component.js").ComponentApi<"auth">;
  authPassword: import("@convex-dev/auth/components/password/_generated/component.js").ComponentApi<"authPassword">;
  authUsername: import("@convex-dev/auth/components/username/_generated/component.js").ComponentApi<"authUsername">;
};
