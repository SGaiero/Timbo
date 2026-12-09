import type * as React from "react";
import { redirect } from "next/navigation";
import { PanelShell } from "@/components/layout/panel-shell";
import { getSessionUser } from "@/core/auth/session";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/panel");

  return <PanelShell>{children}</PanelShell>;
}
