"use client";

import { Dashboard } from "@/components/Dashboard";
import { RecoilProvider } from "@/recoil/RecoilProvider";

export function DashboardRoot() {
  return (
    <RecoilProvider>
      <Dashboard />
    </RecoilProvider>
  );
}
