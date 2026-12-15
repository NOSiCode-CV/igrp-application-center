import "server-only";

import { cache } from "react";

import { fetchCurrentUserAction } from "@igrp/framework-next/actions";
import type { IGRPUserArgs } from "@igrp/framework-next-types";

import { getFileUrl } from "@/actions/file";

/**
 * The header and sidebar user, with the picture as a URL. Access Management
 * stores the picture as a storage path (`/public/users/…`), and the framework
 * hands it to the avatar as is, so it loaded from this app's origin: a 404 on
 * every page (V3-03). Without a URL the avatar shows the initials.
 * Cached per request: the header and the sidebar both ask.
 */
export const getLayoutUser = cache(async (): Promise<IGRPUserArgs | null> => {
  const result = await fetchCurrentUserAction();
  if (!result.ok) throw new Error(result.error);
  const user = result.data;
  if (!user?.picture) return user;
  const file = await getFileUrl(user.picture);
  return { ...user, picture: file.success ? file.data.url : undefined };
});
