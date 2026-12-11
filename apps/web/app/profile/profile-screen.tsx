"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { ProfileWorkspace } from "@/modules/student-intelligence/profile/ProfileWorkspace";
import type { ProfileView } from "@/modules/student-intelligence/profile/contract";

function messageOf(result: { status: string; message?: string }): string | null {
  if (result.status === "saved" || result.status === "ready") return null;
  if (result.status === "error") return result.message ?? "The change was not saved.";
  if (result.status === "permission-denied") return "This profile cannot be changed from this account.";
  if (result.status === "incomplete") return "Finish setting up this account first.";
  if (result.status === "unauthenticated") return "Sign in to change this profile.";
  return "The change was not saved.";
}

export function ProfileScreen() {
  const profile = useQuery(api.profile.mine);
  const prepareCatalog = useMutation(api.profile.prepareCatalog);
  const updateProfile = useMutation(api.profile.updateProfile);
  const updateSettings = useMutation(api.profile.updateSettings);
  const updateNotifications = useMutation(api.profile.updateNotifications);
  const addTask = useMutation(api.profile.addTask);
  const setTaskStatus = useMutation(api.profile.setTaskStatus);
  const saveProgram = useMutation(api.profile.saveProgram);
  const unsaveProgram = useMutation(api.profile.unsaveProgram);
  const revokeConsent = useMutation(api.profile.revokeConsent);
  const requestDeletion = useMutation(api.profile.requestDeletion);
  const cancelDeletion = useMutation(api.profile.cancelDeletion);
  const correctCourse = useMutation(api.profile.correctCourse);
  const [catalogReady, setCatalogReady] = useState(false);

  useEffect(() => {
    if (!profile || profile.status !== "ready" || catalogReady) return;
    void prepareCatalog({}).then(() => setCatalogReady(true));
  }, [profile, catalogReady, prepareCatalog]);

  if (profile === undefined) return <ProfileWorkspace state="loading" />;
  if (profile.status === "unauthenticated") return <ProfileWorkspace state="empty" />;
  if (profile.status === "incomplete") return <ProfileWorkspace state="incomplete" />;
  if (profile.status === "permission-denied") return <ProfileWorkspace state="permission-denied" />;

  const view: ProfileView = {
    email: profile.email,
    displayName: profile.displayName,
    preferredName: profile.preferredName,
    phone: profile.phone,
    timezone: profile.timezone,
    reducedMotion: profile.reducedMotion,
    largerText: profile.largerText,
    empty: profile.empty,
    notifications: profile.notifications,
    tasks: profile.tasks.map((task) => ({ ...task, id: task.id })),
    receipts: profile.receipts.map((receipt) => ({ ...receipt, id: receipt.id })),
    deletion: profile.deletion,
    catalog: profile.catalog,
    savedPrograms: profile.savedPrograms,
    courses: profile.courses.map((course) => ({ ...course, id: course.id })),
    corrections: profile.corrections.map((correction) => ({
      ...correction,
      id: correction.id,
      courseId: correction.courseId,
    })),
  };

  return (
    <ProfileWorkspace
      state={view.empty ? "empty" : "success"}
      profile={view}
      actions={{
        onSaveProfile: async (input) => messageOf(await updateProfile(input)),
        onSaveSettings: async (input) => messageOf(await updateSettings(input)),
        onSaveNotifications: async (input) =>
          messageOf(
            await updateNotifications({
              inAppTasks: input.inAppTasks,
              inAppDeadlines: input.inAppDeadlines,
              inAppPolicyChanges: input.inAppPolicyChanges,
              emailTasks: input.emailTasks,
              emailDeadlines: input.emailDeadlines,
            }),
          ),
        onAddTask: async (input) => {
          const result = await addTask(input);
          if (result.status === "saved" && result.duplicate) return "That task is already on the list.";
          return messageOf(result);
        },
        onSetTaskStatus: async (taskId, status) =>
          messageOf(await setTaskStatus({ taskId: taskId as never, status })),
        onSaveProgram: async (slug) => messageOf(await saveProgram({ slug })),
        onUnsaveProgram: async (slug) => messageOf(await unsaveProgram({ slug })),
        onRevokeConsent: async (receiptId) =>
          messageOf(await revokeConsent({ receiptId: receiptId as never })),
        onRequestDeletion: async (reason) => messageOf(await requestDeletion({ reason })),
        onCancelDeletion: async () => messageOf(await cancelDeletion({})),
        onCorrectCourse: async (input) =>
          messageOf(
            await correctCourse({
              courseId: input.courseId as never,
              field: input.field,
              nextValue: input.nextValue,
              reason: input.reason,
            }),
          ),
      }}
    />
  );
}
