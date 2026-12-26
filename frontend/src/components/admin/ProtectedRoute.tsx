"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [checked, setChecked] = useState(false);
  const [authed, setAuthed] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem("admin_token");
    if (!token) {
      router.replace("/admin");
    } else {
      queueMicrotask(() => { if (active) setAuthed(true); });
    }
    queueMicrotask(() => { if (active) setChecked(true); });
    return () => { active = false; };
  }, [router]);

  if (!checked || !authed) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <Sidebar />
      <main className="admin-main" id="admin-content">{children}</main>
    </div>
  );
}
