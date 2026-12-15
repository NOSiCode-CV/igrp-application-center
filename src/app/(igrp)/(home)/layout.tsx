import { redirect } from "next/navigation";

import { getCurrentUserOnce, getLayoutConfig, verifySession } from "@/lib/dal";
import { isAuthBypass } from "@/lib/utilities";

const TEMPORARY_STATUS = "TEMPORARY";

export default async function HomeLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await verifySession();
  // Preview has no user to check: the pages show their own "unavailable" state.
  if (isAuthBypass()) return <>{children}</>;

  const [user] = await Promise.all([getCurrentUserOnce(), getLayoutConfig()]);

  if (!user.success) {
    if (user.status === 403) redirect("/invite/pending");
    throw new Error(user.error);
  }

  if ((user.data?.status as string | undefined) === TEMPORARY_STATUS) {
    redirect("/invite/pending");
  }

  return <>{children}</>;
}
