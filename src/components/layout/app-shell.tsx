import type * as React from "react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SetupNotice } from "@/components/layout/setup-notice";
import { TopBar } from "@/components/layout/top-bar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <TopBar />
      <div className="mx-auto w-full max-w-3xl px-4 pt-3">
        <SetupNotice />
      </div>
      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4">{children}</main>
      <BottomNav />
    </div>
  );
}
