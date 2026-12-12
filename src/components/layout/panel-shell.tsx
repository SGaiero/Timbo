import type * as React from "react";
import { PanelNav } from "@/components/layout/panel-nav";
import { PanelTopBar } from "@/components/layout/panel-top-bar";
import { SetupNotice } from "@/components/layout/setup-notice";

export function PanelShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <PanelTopBar />
      <div className="mx-auto flex w-full max-w-[1440px]">
        <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-60 shrink-0 overflow-y-auto border-r border-line md:block">
          <PanelNav variant="sidebar" />
        </aside>
        <div className="min-w-0 flex-1">
          <PanelNav />
          <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-4 md:px-6 md:pt-6 lg:px-8">
            <SetupNotice />
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
