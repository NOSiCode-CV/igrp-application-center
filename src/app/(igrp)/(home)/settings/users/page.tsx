import type { Metadata } from "next";

import { igrpAssertAuthorize } from "@igrp/framework-next";
import { getTranslations } from "next-intl/server";

import { getUserInvitations, getUsers } from "@/actions/user";
import { UserList } from "@/features/users/components/user-list";
import { USERS_LIST_PERMISSION } from "@/lib/constants";
import { getCurrentUserOnce } from "@/lib/dal";
import { HttpStatusError } from "@/lib/errors";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("users.list");
  return { title: t("title"), description: t("description") };
}

export default async function UserPage() {
  // Refuse before any data is fetched; the AM API enforces the same permission.
  await igrpAssertAuthorize(USERS_LIST_PERMISSION);

  const [usersResult, invitationsResult, currentUserResult] = await Promise.all(
    [getUsers(), getUserInvitations(), getCurrentUserOnce()],
  );

  if (!usersResult.success) {
    throw new HttpStatusError(usersResult.status, usersResult.error);
  }

  // On failure the client query fetches again and shows its own error, not «no invitations».
  const initialInvitations = invitationsResult.success
    ? invitationsResult.data
    : undefined;

  const currentUserId = currentUserResult.success
    ? currentUserResult.data.id
    : undefined;

  return (
    <UserList
      initialUsers={usersResult.data}
      initialInvitations={initialInvitations}
      currentUserId={currentUserId}
    />
  );
}
