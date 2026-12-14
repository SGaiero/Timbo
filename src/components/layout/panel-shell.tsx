import type * as React from "react";
import { PanelNav } from "@/components/layout/panel-nav";
import { PanelTopBar } from "@/components/layout/panel-top-bar";
import { SetupNotice } from "@/components/layout/setup-notice";
import { WorkspaceSidebar } from "@/components/layout/workspace-sidebar";

export function PanelShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-background">
      <WorkspaceSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <PanelTopBar />
        <PanelNav />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16 pt-5 md:px-8 md:pt-7">
          <SetupNotice />
          {children}
        </main>
      </div>
    </div>
  );
}
