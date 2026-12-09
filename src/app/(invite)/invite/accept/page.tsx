import type { Metadata } from "next";
import { Suspense } from "react";

import { getTranslations } from "next-intl/server";

import { AcceptInvitePage } from "@/features/users/components/invite/accept-invite-page";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getTranslations("users.invite.accept"))("pageTitle"),
  };
}

export default function Page() {
  return (
    <Suspense>
      <AcceptInvitePage />
    </Suspense>
  );
}
