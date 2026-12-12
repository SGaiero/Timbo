import type * as React from "react";
import { redirect } from "next/navigation";
import { PanelShell } from "@/components/layout/panel-shell";
import { getCurrentProfile } from "@/core/auth/session";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/panel");
  if (profile.accountType !== "venue" && !profile.isAdmin) {
    redirect("/inicio");
  }

  return <PanelShell>{children}</PanelShell>;
}
