import type * as React from "react";
import { PanelNav } from "@/components/layout/panel-nav";
import { SetupNotice } from "@/components/layout/setup-notice";
import { TopBar } from "@/components/layout/top-bar";

export function PanelShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <TopBar />
      <PanelNav />
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4">
        <SetupNotice />
        {children}
      </main>
    </div>
  );
}
