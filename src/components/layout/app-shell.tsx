import type * as React from "react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { PullToRefresh } from "@/components/layout/pull-to-refresh";
import { PushRegister } from "@/components/layout/push-register";
import { SetupNotice } from "@/components/layout/setup-notice";
import { TopBar } from "@/components/layout/top-bar";
import { WorkspaceSidebar } from "@/components/layout/workspace-sidebar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-background">
      <PullToRefresh />
      <PushRegister />
      <WorkspaceSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-16 md:pt-7">
          <SetupNotice />
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
