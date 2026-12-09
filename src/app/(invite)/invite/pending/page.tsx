import type { Metadata } from "next";

import { getTranslations } from "next-intl/server";

import { InvitePendingState } from "@/features/users/components/invite/invite-pending-state";
import { verifySession } from "@/lib/dal";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getTranslations("users.invite.pendingState"))("pageTitle"),
  };
}

export default async function InvitePendingPage() {
  const session = await verifySession();
  return <InvitePendingState email={session.user?.email ?? undefined} />;
}
