import type { Metadata } from "next";
import { cache } from "react";

import { igrpAssertAuthorize } from "@igrp/framework-next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getTranslations } from "next-intl/server";

import { getUser } from "@/actions/user";
import { UserDetailView } from "@/features/users/components/user-detail-view";
import { userKeys } from "@/features/users/query-keys";
import { USERS_VIEW_PERMISSION } from "@/lib/constants";
import { HttpStatusError } from "@/lib/errors";
import { getQueryClient } from "@/providers/query-client.server";

export const dynamic = "force-dynamic";

// One fetch for the metadata and the page body in the same request.
const getUserCached = cache(getUser);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const result = await getUserCached(id);
  // The « · Centro de Aplicações» suffix comes from the root layout template.
  if (result.success && result.data.name) return { title: result.data.name };
  return { title: (await getTranslations("users.list"))("title") };
}

export default async function UserPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Refuse before any data is fetched; the AM API enforces the same permission.
  await igrpAssertAuthorize(USERS_VIEW_PERMISSION);

  const { id } = await params;
  const queryClient = getQueryClient();
  // fetchQuery (unlike prefetchQuery) rethrows the queryFn error, so an
  // HTTP failure reaches the segment error boundary as a status page.
  await queryClient.fetchQuery({
    queryKey: userKeys.detail(id),
    queryFn: async () => {
      const result = await getUserCached(id);
      if (!result.success) {
        throw new HttpStatusError(result.status, result.error);
      }
      return result.data;
    },
  });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <UserDetailView id={id} />
    </HydrationBoundary>
  );
}
