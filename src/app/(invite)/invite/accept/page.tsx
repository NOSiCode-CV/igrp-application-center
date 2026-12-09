import type { Metadata } from "next";
import { Suspense } from "react";

import { getTranslations } from "next-intl/server";

import { AcceptInvitePage } from "@/features/users/components/invite/accept-invite-page";
import { InviteSuspenseFallback } from "@/features/users/components/invite/invite-suspense-fallback";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getTranslations("users.invite.accept"))("pageTitle"),
  };
}

export default function Page() {
  return (
    <Suspense fallback={<InviteSuspenseFallback />}>
      <AcceptInvitePage />
    </Suspense>
  );
}
