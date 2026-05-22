"use client";

import { Sidebar } from "./sidebar";
import { Header } from "./header";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen bg-[#faf7f2]">
      <Sidebar />
      <div className="flex flex-1 flex-col pl-64">
        <Header />
        <main className="flex-1 overflow-y-auto p-6 bg-gradient-to-br from-[#faf7f2] via-[#faf7f2] to-[#f5ebe0]/50">
          {children}
        </main>
      </div>
    </div>
  );
}
