/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as accountDeletion from "../accountDeletion.js";
import type * as accountGuard from "../accountGuard.js";
import type * as accountSearch from "../accountSearch.js";
import type * as pdfMonitor from "../pdfMonitor.js";
import type * as admin from "../admin.js";
import type * as adnSchools from "../adnSchools.js";
import type * as applicantReview from "../applicantReview.js";
import type * as applicationModel from "../applicationModel.js";
import type * as applications from "../applications.js";
import type * as calculation from "../calculation.js";
import type * as classify from "../classify.js";
import type * as clerkSync from "../clerkSync.js";
import type * as cohorts from "../cohorts.js";
import type * as collegeAttendance from "../collegeAttendance.js";
import type * as collegeBrands from "../collegeBrands.js";
import type * as collegeDirectory from "../collegeDirectory.js";
import type * as crons from "../crons.js";
import type * as documentIdentity from "../documentIdentity.js";
import type * as documentReader from "../documentReader.js";
import type * as emailQueue from "../emailQueue.js";
import type * as emailTemplates from "../emailTemplates.js";
import type * as evidence from "../evidence.js";
import type * as fileRelease from "../fileRelease.js";
import type * as guideSchema from "../guideSchema.js";
import type * as guides from "../guides.js";
import type * as http from "../http.js";
import type * as infoSessions from "../infoSessions.js";
import type * as intake from "../intake.js";
import type * as mail from "../mail.js";
import type * as mailTest from "../mailTest.js";
import type * as metricSummary from "../metricSummary.js";
import type * as metrics from "../metrics.js";
import type * as names from "../names.js";
import type * as onboarding from "../onboarding.js";
import type * as ownerGate from "../ownerGate.js";
import type * as poolInterests from "../poolInterests.js";
import type * as poolModel from "../poolModel.js";
import type * as portals from "../portals.js";
import type * as programPolicy from "../programPolicy.js";
import type * as programRelease from "../programRelease.js";
import type * as providerCleanup from "../providerCleanup.js";
import type * as providerTasks from "../providerTasks.js";
import type * as readings from "../readings.js";
import type * as recordFields from "../recordFields.js";
import type * as records from "../records.js";
import type * as reviewModel from "../reviewModel.js";
import type * as sessionAnalytics from "../sessionAnalytics.js";
import type * as sessionAttendance from "../sessionAttendance.js";
import type * as sessionModel from "../sessionModel.js";
import type * as sessionVerification from "../sessionVerification.js";
import type * as setup from "../setup.js";
import type * as staff from "../staff.js";
import type * as staffAccess from "../staffAccess.js";
import type * as staffChecks from "../staffChecks.js";
import type * as staffEmail from "../staffEmail.js";
import type * as staffIdentity from "../staffIdentity.js";
import type * as students from "../students.js";
import type * as syllabi from "../syllabi.js";
import type * as testAccounts from "../testAccounts.js";
import type * as transcripts from "../transcripts.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  accountDeletion: typeof accountDeletion;
  accountGuard: typeof accountGuard;
  accountSearch: typeof accountSearch;
  pdfMonitor: typeof pdfMonitor;
  admin: typeof admin;
  adnSchools: typeof adnSchools;
  applicantReview: typeof applicantReview;
  applicationModel: typeof applicationModel;
  applications: typeof applications;
  calculation: typeof calculation;
  classify: typeof classify;
  clerkSync: typeof clerkSync;
  cohorts: typeof cohorts;
  collegeAttendance: typeof collegeAttendance;
  collegeBrands: typeof collegeBrands;
  collegeDirectory: typeof collegeDirectory;
  crons: typeof crons;
  documentIdentity: typeof documentIdentity;
  documentReader: typeof documentReader;
  emailQueue: typeof emailQueue;
  emailTemplates: typeof emailTemplates;
  evidence: typeof evidence;
  fileRelease: typeof fileRelease;
  guideSchema: typeof guideSchema;
  guides: typeof guides;
  http: typeof http;
  infoSessions: typeof infoSessions;
  intake: typeof intake;
  mail: typeof mail;
  mailTest: typeof mailTest;
  metricSummary: typeof metricSummary;
  metrics: typeof metrics;
  names: typeof names;
  onboarding: typeof onboarding;
  ownerGate: typeof ownerGate;
  poolInterests: typeof poolInterests;
  poolModel: typeof poolModel;
  portals: typeof portals;
  programPolicy: typeof programPolicy;
  programRelease: typeof programRelease;
  providerCleanup: typeof providerCleanup;
  providerTasks: typeof providerTasks;
  readings: typeof readings;
  recordFields: typeof recordFields;
  records: typeof records;
  reviewModel: typeof reviewModel;
  sessionAnalytics: typeof sessionAnalytics;
  sessionAttendance: typeof sessionAttendance;
  sessionModel: typeof sessionModel;
  sessionVerification: typeof sessionVerification;
  setup: typeof setup;
  staff: typeof staff;
  staffAccess: typeof staffAccess;
  staffChecks: typeof staffChecks;
  staffEmail: typeof staffEmail;
  staffIdentity: typeof staffIdentity;
  students: typeof students;
  syllabi: typeof syllabi;
  testAccounts: typeof testAccounts;
  transcripts: typeof transcripts;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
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
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
