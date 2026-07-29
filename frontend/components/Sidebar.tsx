"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Wallet,
  CalendarCheck,
  Package,
  Users,
  Activity,
  FileText,
  BarChart3,
  Settings,
  ShieldAlert,
  ChevronRight
} from "lucide-react";
import { motion } from "framer-motion";
import { isRoleAllowed, RoleName } from "@/lib/auth";

interface NavItem {
  name: string;
  href: string;
  icon: any;
  roles?: RoleName[];
}

const navItems: NavItem[] = [
  { name: "แดชบอร์ด", href: "/dashboard", icon: LayoutDashboard },
  { name: "ส่งเงินประจำสัปดาห์ ($30K)", href: "/dues", icon: CalendarCheck },
  { name: "ระบบการเงิน", href: "/finance", icon: Wallet },
  { name: "คลังสินค้า & อาวุธ", href: "/inventory", icon: Package },
  { name: "จัดการสมาชิก", href: "/members", icon: Users },
  { name: "บันทึกกิจกรรม", href: "/activities", icon: Activity },
  { name: "ระบบประวัติ Log", href: "/logs", icon: FileText, roles: ["Boss", "Miniboss"] },
  { name: "สถิติ & บทวิเคราะห์", href: "/statistics", icon: BarChart3 },
  { name: "ตั้งค่าโปรไฟล์ส่วนตัว", href: "/settings", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <aside className="w-64 bg-[#141414] border-r border-[#2A2A2A] h-screen sticky top-0 flex flex-col justify-between z-30 font-kanit">
      {/* Top Section / Brand */}
      <div>
        <div className="p-5 border-b border-[#2A2A2A] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#C8A24C] to-[#E3C26E] p-[1px] shadow-gold-glow">
              <div className="w-full h-full bg-[#090909] rounded-[7px] flex items-center justify-center">
                <ShieldAlert className="w-5 h-5 text-[#C8A24C]" />
              </div>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wider text-white flex items-center gap-1">
                BLACK <span className="text-[#C8A24C]">MAMBAS</span>
              </h1>
              <p className="text-[10px] text-[#888888] tracking-widest uppercase font-semibold">
                Familie
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-180px)]">
          {navItems
            .filter((item) => !item.roles || !mounted || isRoleAllowed(item.roles))
            .map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`group relative flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-r from-[#1D1D1D] to-[#141414] text-[#C8A24C] border-l-4 border-[#C8A24C] shadow-lg shadow-black/40"
                      : "text-[#888888] hover:text-[#ECECEC] hover:bg-[#1D1D1D]/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${
                        isActive ? "text-[#C8A24C]" : "text-[#888888]"
                      }`}
                    />
                    <span className="tracking-wide">{item.name}</span>
                  </div>
                  {isActive && (
                    <motion.div
                      layoutId="sidebarActive"
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    >
                      <ChevronRight className="w-4 h-4 text-[#C8A24C]" />
                    </motion.div>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Rank Badge */}
      <div className="p-4 border-t border-[#2A2A2A] bg-[#090909]/40">
        <div className="flex items-center justify-between bg-[#1D1D1D] p-3 rounded-lg border border-[#2A2A2A]">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] animate-pulse" />
            <span className="text-xs text-[#888888]">สถานะการเชื่อมต่อ</span>
          </div>
          <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40 text-[10px]">
            เข้ารหัสความปลอดภัย
          </span>
        </div>
      </div>
    </aside>
  );
}
