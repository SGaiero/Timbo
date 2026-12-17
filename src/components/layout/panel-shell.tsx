import type * as React from "react";
import { PanelNav } from "@/components/layout/panel-nav";
import { PanelTopBar } from "@/components/layout/panel-top-bar";
import { PullToRefresh } from "@/components/layout/pull-to-refresh";
import { PushRegister } from "@/components/layout/push-register";
import { SetupNotice } from "@/components/layout/setup-notice";
import { WorkspaceSidebar } from "@/components/layout/workspace-sidebar";
import { countMyPendingVenueBookings } from "@/features/bookings/data/queries";

export async function PanelShell({ children }: { children: React.ReactNode }) {
  const pendingBookingsCount = await countMyPendingVenueBookings();

  return (
    <div className="flex min-h-dvh bg-background">
      <PullToRefresh />
      <PushRegister />
      <WorkspaceSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <PanelTopBar />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-16 md:pt-7">
          <SetupNotice />
          {children}
        </main>
      </div>
      <PanelNav pendingBookingsCount={pendingBookingsCount} />
    </div>
  );
}
