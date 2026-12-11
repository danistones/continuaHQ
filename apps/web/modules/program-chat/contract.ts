/** ST-003, AG-001, ST-012, CO-006, AD-004 program knowledge chat. */
export type ChatCitation = {
  versionLabel: string;
  locator: string;
  excerpt: string;
  heading: string;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  body: string;
  citationState: "none" | "complete" | "incomplete" | "unknown";
  policyVersionLabel?: string;
  citations: readonly ChatCitation[];
  offerAskProgram: boolean;
  createdAt: number;
};

export type ChatProgram = {
  id: string;
  slug: string;
  name: string;
  track: string;
  versionLabel: string;
};

export type ChatThread = {
  id: string;
  title: string;
  programId: string;
  updatedAt: number;
};

export type SharedStudentThread = {
  id: string;
  title: string;
  studentUserId: string;
  studentName: string;
};

export type SavedCitation = {
  id: string;
  versionLabel: string;
  locator: string;
  excerpt: string;
  heading: string;
  programName: string;
};

export type ChatDraft = {
  id: string;
  question: string;
  status: string;
  threadId: string;
};

export type ChatReferral = {
  id: string;
  question: string;
  route: string;
  status: string;
};

export type ProgramChatState =
  | "loading"
  | "empty"
  | "success"
  | "error"
  | "incomplete"
  | "permission-denied";

export type ProgramChatProps = {
  state: ProgramChatState;
  audience?: "student" | "counselor" | "staff";
  message?: string;
  programs?: ChatProgram[];
  threads?: ChatThread[];
  sharedThreads?: SharedStudentThread[];
  activeThreadId?: string | null;
  threadShared?: boolean;
  viewingShared?: boolean;
  messages?: ChatMessage[];
  savedCitations?: SavedCitation[];
  drafts?: ChatDraft[];
  referrals?: ChatReferral[];
  pending?: boolean;
  searchText?: string;
  searchResults?: Array<{ id: string; label: string }>;
  onSelectProgram?: (programId: string) => Promise<void> | void;
  onSelectThread?: (threadId: string) => Promise<void> | void;
  onSelectSharedThread?: (threadId: string, studentUserId: string) => Promise<void> | void;
  onShareThread?: (shared: boolean) => Promise<void> | void;
  onAsk?: (question: string) => Promise<void> | void;
  onSaveCitation?: (messageId: string, citationIndex: number) => Promise<void> | void;
  onSearch?: (text: string) => Promise<void> | void;
  onDraftAsk?: (question: string) => Promise<string | void> | string | void;
  onConfirmAsk?: (draftId: string) => Promise<void> | void;
  onCancelAsk?: (draftId: string) => Promise<void> | void;
  onRetry?: () => Promise<void> | void;
};
