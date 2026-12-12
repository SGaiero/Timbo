import type * as React from "react";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SetupNotice } from "@/components/layout/setup-notice";
import { TopBar } from "@/components/layout/top-bar";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <TopBar />
      <div className="mx-auto w-full max-w-7xl px-4 pt-4 md:px-6 lg:px-8">
        <SetupNotice />
      </div>
      <main className="mx-auto w-full max-w-7xl px-4 pb-28 pt-4 md:px-6 md:pb-14 md:pt-6 lg:px-8">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
