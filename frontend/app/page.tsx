"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("gang_token");
    if (token) {
      router.push("/dashboard");
    } else {
      router.push("/login");
    }
  }, [router]);

  return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 border-4 border-[#C8A24C] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs tracking-widest uppercase text-[#888888] font-semibold">
          Authenticating Syndicate Terminal...
        </p>
      </div>
    </div>
  );
}
