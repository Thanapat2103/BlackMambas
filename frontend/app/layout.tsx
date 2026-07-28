"use client";

import React, { useState } from "react";
import "./globals.css";
import Providers from "@/components/Providers";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import GlobalSearchModal from "@/components/GlobalSearchModal";
import { usePathname } from "next/navigation";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const isLoginPage = pathname === "/login";

  return (
    <html lang="en" className="dark">
      <head>
        <title>BLACK MAMBAS Familie - Command Center</title>
        <meta
          name="description"
          content="BLACK MAMBAS Familie gang management system for FiveM."
        />
      </head>
      <body className="bg-[#090909] text-[#ECECEC] font-kanit min-h-screen selection:bg-[#C8A24C] selection:text-[#090909]">
        <Providers>
          {isLoginPage ? (
            <main className="min-h-screen flex items-center justify-center p-4">
              {children}
            </main>
          ) : (
            <div className="flex min-h-screen">
              <Sidebar />
              <div className="flex-1 flex flex-col min-w-0">
                <Topbar onOpenSearch={() => setIsSearchOpen(true)} />
                <main className="p-6 flex-1 bg-[#090909] bg-radial-glow overflow-y-auto">
                  {children}
                </main>
              </div>
              <GlobalSearchModal
                isOpen={isSearchOpen}
                onClose={() => setIsSearchOpen(false)}
              />
            </div>
          )}
        </Providers>
      </body>
    </html>
  );
}
