import type { Metadata } from "next";

import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getTranslations } from "next-intl/server";

import { InviteAcceptedToast } from "@/features/users/components/invite/invite-accepted-toast";
import { prefetchCurrentUserDashboard } from "@/features/users/prefetch";
import { EnterpriseWorkspace } from "@/features/workspace";
import { getQueryClient } from "@/providers/query-client.server";

export async function generateMetadata(): Promise<Metadata> {
  // «Início · …»: without it the tab showed only the app name (V3-07, R25).
  const t = await getTranslations("workspace.home");
  return { title: t("title") };
}

export default async function HomeIGRP() {
  const queryClient = getQueryClient();
  await prefetchCurrentUserDashboard(queryClient);
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      {/* No viewport-derived height and no `overflow-hidden`: this page
          scrolls with the document, like settings, users and profile. The
          previous version pinned itself to `100dvh` minus the framework
          chrome so an inner panel could own the scroll — which drew a second
          scrollbar inside the page, inset from the window edge. */}
      <div className="flex flex-col bg-muted/10">
        <InviteAcceptedToast />
        <EnterpriseWorkspace />
      </div>
    </HydrationBoundary>
  );
}
