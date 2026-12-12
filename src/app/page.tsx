import { redirect } from "next/navigation";
import { getCurrentProfile, homeFor } from "@/core/auth/session";

export default async function RootPage() {
  const profile = await getCurrentProfile();
  redirect(homeFor(profile?.accountType ?? null));
}
