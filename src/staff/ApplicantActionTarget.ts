import { createContext } from "react";

// Keep file permissions and download state in the review while placing the
// actions next to the identifiers in the shared applicant header.
export const ApplicantActionTarget = createContext<HTMLDivElement | null>(null);
