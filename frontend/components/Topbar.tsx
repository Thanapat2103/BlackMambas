"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  Users,
  Wallet,
  Clock,
  LogOut,
  UserCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getUserRole } from "@/lib/auth";

interface TopbarProps {
  onOpenSearch: () => void;
}

function formatRelativeTime(dateString: string) {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return "เมื่อสักครู่";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes} นาทีที่แล้ว`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours} ชม. ที่แล้ว`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays} วันที่แล้ว`;
}

export default function Topbar({ onOpenSearch }: TopbarProps) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [role, setRole] = useState<string>("");
  const [stats, setStats] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [readIds, setReadIds] = useState<number[]>([]);
  const [time, setTime] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    setMounted(true);
    setRole(getUserRole());
    try {
      const saved = typeof window !== "undefined" ? localStorage.getItem("read_notification_ids") : null;
      if (saved) setReadIds(JSON.parse(saved));
    } catch (err) {}
  }, []);

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    const newRead = Array.from(new Set([...readIds, ...allIds]));
    setReadIds(newRead);
    try {
      if (typeof window !== "undefined") {
        localStorage.setItem("read_notification_ids", JSON.stringify(newRead));
      }
    } catch (err) {}
  };

  const toggleNotifications = () => {
    if (!showNotifications) {
      markAllAsRead();
    }
    setShowNotifications(!showNotifications);
  };

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const fetchUser = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("gang_token") || "" : "";
      if (!token) return;
      const res = await fetch("http://localhost:8080/api/v1/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStats = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("gang_token") || "" : "";
      const res = await fetch("http://localhost:8080/api/v1/dashboard", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("gang_token") || "" : "";
      if (!token) return;
      const res = await fetch("http://localhost:8080/api/v1/activities", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data: any[] = await res.json();
        const currentRole = user?.member?.role?.name || role || getUserRole() || "Member";
        const currentUsername = user?.username || "";
        const currentName = user?.member?.name || "";

        const filtered = (data || []).filter((item) => {
          const targetRole = item.target_role || "";
          const targetUser = item.target_username || "";

          if (!targetRole && !targetUser) return true;
          if (targetRole === "All") return true;

          if (targetRole) {
            const allowedRoles = targetRole.split(",").map((r: string) => r.trim());
            if (allowedRoles.includes(currentRole)) return true;
          }

          if (targetUser) {
            if (
              targetUser.toLowerCase() === currentUsername.toLowerCase() ||
              targetUser.toLowerCase() === currentName.toLowerCase()
            ) {
              return true;
            }
          }

          return false;
        });

        setNotifications(filtered.slice(0, 8));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchUser();
    fetchStats();
    fetchNotifications();

    let ws: WebSocket | null = null;
    const connectWS = () => {
      try {
        ws = new WebSocket("ws://localhost:8080/ws");
        ws.onmessage = () => {
          fetchStats();
          fetchNotifications();
        };
        ws.onclose = () => {
          setTimeout(connectWS, 3000);
        };
      } catch (err) {
        console.error(err);
      }
    };
    connectWS();

    return () => {
      if (ws) ws.close();
    };
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString("th-TH", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }) + " น."
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("gang_token");
    router.push("/login");
  };

  return (
    <header className="h-16 bg-[#141414]/90 backdrop-blur-md border-b border-[#2A2A2A] sticky top-0 z-20 px-6 flex items-center justify-between font-kanit">
      {/* Global Search Quick Trigger */}
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenSearch}
          className="flex items-center gap-3 px-4 py-2 bg-[#090909] border border-[#2A2A2A] rounded-lg text-xs text-[#888888] hover:border-[#C8A24C] transition-all w-64 justify-between group"
        >
          <div className="flex items-center gap-2">
            <Search className="w-4 h-4 text-[#888888] group-hover:text-[#C8A24C]" />
            <span>ค้นหาข้อมูลระบบแก๊ง...</span>
          </div>
          <kbd className="bg-[#1D1D1D] px-1.5 py-0.5 rounded text-[10px] text-[#ECECEC] border border-[#2A2A2A]">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Center / Stats Quick Bar */}
      <div className="hidden md:flex items-center gap-6">
        <div className="flex items-center gap-2 bg-[#090909] px-3.5 py-1.5 rounded-lg border border-[#2A2A2A]">
          <Wallet className="w-4 h-4 text-[#C8A24C]" />
          <span className="text-xs text-[#888888]">ยอดเงินรวม:</span>
          <span className="text-sm font-bold text-[#2ECC71] tracking-wide">
            ${(stats?.current_balance ?? 0).toLocaleString()}
          </span>
        </div>

        <div className="flex items-center gap-2 bg-[#090909] px-3.5 py-1.5 rounded-lg border border-[#2A2A2A]">
          <Users className="w-4 h-4 text-[#C8A24C]" />
          <span className="text-xs text-[#888888]">สมาชิกออนไลน์:</span>
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#2ECC71] animate-ping" />
            {stats?.online_members ?? 0} / {stats?.total_members ?? 0} คน
          </span>
        </div>

        <div className="flex items-center gap-2 bg-[#090909] px-3.5 py-1.5 rounded-lg border border-[#2A2A2A]">
          <Clock className="w-4 h-4 text-[#E3C26E]" />
          <span className="text-xs font-mono font-bold text-[#E3C26E]">
            {time}
          </span>
        </div>
      </div>

      {/* Right User & Notification Bar */}
      <div className="flex items-center gap-4">
        {/* Notification Bell */}
        <div className="relative font-kanit">
          <button
            onClick={toggleNotifications}
            className="relative p-2.5 bg-[#090909] hover:bg-[#1D1D1D] border border-[#2A2A2A] rounded-lg transition-colors text-[#ECECEC]"
          >
            <Bell className="w-4 h-4" />
            {mounted && unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#E74C3C] text-white text-[9px] font-bold rounded-full flex items-center justify-center border border-[#141414] animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute right-0 mt-2 w-80 bg-[#141414] border border-[#2A2A2A] rounded-xl shadow-2xl overflow-hidden z-50 font-kanit"
              >
                <div className="p-3 bg-[#1D1D1D] border-b border-[#2A2A2A] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      การแจ้งเตือน
                    </h3>
                    {unreadCount > 0 && (
                      <span className="bg-[#E74C3C]/20 text-[#E74C3C] text-[9px] font-bold px-1.5 py-0.5 rounded-full border border-[#E74C3C]/40">
                        ใหม่ {unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={markAllAsRead}
                      className="text-[10px] text-[#C8A24C] hover:underline hover:text-[#E3C26E]"
                    >
                      อ่านแล้วทั้งหมด
                    </button>
                    <button onClick={() => setShowNotifications(false)}>
                      <X className="w-4 h-4 text-[#888888] hover:text-white" />
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-[#2A2A2A] max-h-72 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-xs text-[#888888]">
                      ไม่มีการแจ้งเตือนใหม่
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="p-3 hover:bg-[#1D1D1D]/50 transition-colors">
                        <div className="flex items-start gap-2.5">
                          {n.severity === "Success" || n.action_type === "Approved" ? (
                            <CheckCircle2 className="w-4 h-4 text-[#2ECC71] shrink-0 mt-0.5" />
                          ) : n.severity === "Danger" || n.action_type === "Rejected" ? (
                            <XCircle className="w-4 h-4 text-[#E74C3C] shrink-0 mt-0.5" />
                          ) : n.severity === "Warning" || n.action_type === "Delete" ? (
                            <AlertTriangle className="w-4 h-4 text-[#F39C12] shrink-0 mt-0.5" />
                          ) : (
                            <UserCheck className="w-4 h-4 text-[#C8A24C] shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-white truncate">{n.title || n.action_type}</p>
                            <p className="text-[11px] text-[#AAAAAA] line-clamp-2 mt-0.5">{n.description}</p>
                            <div className="flex items-center justify-between mt-1.5 text-[9px] text-[#888888]">
                              <span className="font-mono text-[#C8A24C]">โดย: {n.actor_name || "ระบบ"}</span>
                              <span>{formatRelativeTime(n.created_at)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile Card */}
        <div className="relative">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-3 p-1.5 bg-[#090909] hover:bg-[#1D1D1D] border border-[#2A2A2A] rounded-lg transition-all"
          >
            <div className="w-8 h-8 rounded-md bg-[#1D1D1D] border border-[#C8A24C]/40 overflow-hidden">
              <img
                src={user?.avatar || user?.member?.avatar || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop"}
                alt="Avatar"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                {user?.member?.name || user?.username || "ผู้ใช้งาน"}
                <span className="hud-pill bg-[#C8A24C] text-[#090909] text-[9px] font-black px-1.5 py-0.5">
                  {user?.member?.role?.name || role || "Boss"}
                </span>
              </div>
              <span className="text-[10px] text-[#888888] font-mono">{user?.member?.code_name || user?.citizen_id || "BLACK-MAMBA"}</span>
            </div>
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="absolute right-0 mt-2 w-60 bg-[#141414] border border-[#2A2A2A] rounded-xl shadow-2xl overflow-hidden z-50 p-2 font-kanit"
              >
                <div className="p-3 bg-[#1D1D1D] rounded-lg mb-2 border border-[#2A2A2A]">
                  <p className="text-xs font-bold text-white">{user?.member?.name || user?.username}</p>
                  <p className="text-[10px] text-[#C8A24C] font-semibold">{user?.member?.rank || user?.member?.role?.name || "สมาชิกแก๊ง"}</p>
                  <p className="text-[9px] text-[#888888] font-mono mt-1">เบอร์โทร IC: {user?.citizen_id || user?.member?.code_name || "-"}</p>
                  {user?.email && <p className="text-[9px] text-[#888888] font-mono">{user.email}</p>}
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#E74C3C] hover:bg-[#E74C3C]/10 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  ออกจากระบบ
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
