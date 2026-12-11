import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { PROGRAM_CHAT_FIXTURES } from "../../../../fixtures/program-chat";
import { ProgramChat } from "./ProgramChat";

const meta = {
  title: "Student intelligence/Program chat",
  component: ProgramChat,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ProgramChat>;

export default meta;
type Story = StoryObj<typeof ProgramChat>;

const base = {
  programs: PROGRAM_CHAT_FIXTURES.programs.map((program) => ({ ...program })),
  threads: PROGRAM_CHAT_FIXTURES.threads.map((thread) => ({ ...thread })),
  activeThreadId: "thread-harbor",
  savedCitations: PROGRAM_CHAT_FIXTURES.savedCitations.map((citation) => ({ ...citation })),
};

export const Loading: Story = {
  args: { ...base, state: "loading", messages: [] },
};

export const EmptyThread: Story = {
  args: { ...base, state: "empty", messages: [], threads: [...PROGRAM_CHAT_FIXTURES.threads] },
};

export const Success: Story = {
  args: {
    ...base,
    state: "success",
    messages: [...PROGRAM_CHAT_FIXTURES.successMessages],
  },
};

export const Error: Story = {
  args: {
    ...base,
    state: "error",
    message: "The program guide could not answer. Try again.",
    messages: [...PROGRAM_CHAT_FIXTURES.successMessages],
  },
};

export const IncompleteCitation: Story = {
  args: {
    ...base,
    state: "success",
    messages: [...PROGRAM_CHAT_FIXTURES.incompleteMessages],
  },
};

export const IncompleteQuestion: Story = {
  args: {
    ...base,
    state: "incomplete",
    messages: [],
  },
};

export const PermissionDenied: Story = {
  args: {
    ...base,
    state: "permission-denied",
    message: "This thread belongs to another student.",
    messages: [],
  },
};

export const UnknownWithAskOffer: Story = {
  args: {
    ...base,
    state: "success",
    messages: [...PROGRAM_CHAT_FIXTURES.unknownMessages],
  },
};

export const CounselorChat: Story = {
  args: {
    ...base,
    audience: "counselor",
    state: "success",
    messages: [...PROGRAM_CHAT_FIXTURES.successMessages],
    sharedThreads: [
      {
        id: "thread-shared",
        title: "Harbor College ADN",
        studentUserId: "student-avery",
        studentName: "Avery Chen",
      },
    ],
    referrals: [{ id: "r1", question: "Please confirm the lab rule.", route: "admissions", status: "draft" }],
  },
};

export const CounselorSharedThread: Story = {
  args: {
    ...base,
    audience: "counselor",
    state: "success",
    activeThreadId: "thread-shared",
    viewingShared: true,
    messages: [...PROGRAM_CHAT_FIXTURES.successMessages],
    sharedThreads: [
      {
        id: "thread-shared",
        title: "Harbor College ADN",
        studentUserId: "student-avery",
        studentName: "Avery Chen",
      },
    ],
  },
};
