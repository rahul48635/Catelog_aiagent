"use client";

import dynamic from "next/dynamic";

const ClientDashboard = dynamic(() => import("@/components/DashboardRoot").then((module) => module.DashboardRoot), {
  ssr: false,
  loading: () => (
    <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950">
      Loading dashboard...
    </div>
  )
});

export function DashboardEntry() {
  return <ClientDashboard />;
}
