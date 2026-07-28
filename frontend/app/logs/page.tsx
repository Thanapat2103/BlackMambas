"use client";

import React, { useEffect, useState } from "react";
import { FileText, Search, Download, Filter, FileSpreadsheet } from "lucide-react";
import { motion } from "framer-motion";
import { isRoleAllowed } from "@/lib/auth";
import { getApiUrl } from "@/lib/config";

export default function LogsPage() {
  const [mounted, setMounted] = useState(false);
  const [logs, setLogs] = useState<{ activity: any[]; inventory: any[]; vehicle: any[] }>({
    activity: [],
    inventory: [],
    vehicle: [],
  });
  const [activeTab, setActiveTab] = useState<"activity" | "inventory" | "vehicle">("activity");
  const [search, setSearch] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const token = localStorage.getItem("gang_token") || "";
        const res = await fetch(getApiUrl("/logs"), {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setLogs(data || { activity: [], inventory: [], vehicle: [] });
      } catch (err) {
        console.error(err);
      }
    };
    fetchLogs();
  }, []);

  if (!mounted) return <div className="min-h-[60vh] font-kanit p-6" />;

  if (!isRoleAllowed(["Boss", "Miniboss"])) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] font-kanit p-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-[#E74C3C]/10 border border-[#E74C3C]/40 flex items-center justify-center mb-4">
          <FileText className="w-8 h-8 text-[#E74C3C]" />
        </div>
        <h2 className="text-xl font-black text-white mb-2">สิทธิ์ไม่เพียงพอในการเข้าถึงประวัติ LOGS</h2>
        <p className="text-xs text-[#888888] max-w-md">
          ระบบบันทึกประวัติ Log ได้รับการปกป้องและจำกัดการเข้าถึงเฉพาะหัวหน้าใหญ่ (Boss) และรองหัวหน้าแก๊ง (Miniboss) เท่านั้น
        </p>
      </div>
    );
  }

  const exportLogs = () => {
    const currentLogs = logs[activeTab] || [];
    const jsonStr = JSON.stringify(currentLogs, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GANG_LEDGER_LOGS_${activeTab.toUpperCase()}_${Date.now()}.json`;
    a.click();
  };

  const currentList = logs[activeTab] || [];
  const filtered = currentList.filter(
    (item: any) =>
      item.title?.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase()) ||
      item.item_name?.toLowerCase().includes(search.toLowerCase()) ||
      item.vehicle_name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 font-kanit pb-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#141414] p-6 rounded-xl border border-[#2A2A2A]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40">
              คลังจัดเก็บ LOG
            </span>
            <span className="text-xs text-[#888888]">ประวัติระบบที่ไม่สามารถแก้ไขได้</span>
          </div>
          <h1 className="text-2xl font-black tracking-wide text-white">
            ระบบจัดเก็บประวัติ <span className="text-[#C8A24C]">LOG LOGS</span>
          </h1>
          <p className="text-xs text-[#888888]">
            ค้นหา และส่งออกประวัติระบบ ประวัติคลังอาวุธ ประวัติการเงิน และประวัติการเข้าใช้งานโรงเก็บรถ
          </p>
        </div>

        <button
          onClick={exportLogs}
          className="px-4 py-2.5 gold-button rounded-lg text-xs font-bold flex items-center gap-2"
        >
          <FileSpreadsheet className="w-4 h-4" /> ส่งออกไฟล์ LOGS
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#141414] p-4 rounded-xl border border-[#2A2A2A]">
        <div className="flex bg-[#090909] p-1 rounded-lg border border-[#2A2A2A] w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("activity")}
            className={`px-4 py-2 text-xs font-bold rounded-md transition-all ${
              activeTab === "activity"
                ? "bg-[#C8A24C] text-[#090909]"
                : "text-[#888888] hover:text-white"
            }`}
          >
            LOG ระบบทั่วไป
          </button>
          <button
            onClick={() => setActiveTab("inventory")}
            className={`px-4 py-2 text-xs font-bold rounded-md transition-all ${
              activeTab === "inventory"
                ? "bg-[#C8A24C] text-[#090909]"
                : "text-[#888888] hover:text-white"
            }`}
          >
            LOG คลังอาวุธ
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#888888] absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาข้อมูลประวัติ..."
            className="w-full bg-[#090909] border border-[#2A2A2A] rounded-lg py-2 pl-9 pr-3 text-xs text-white focus:outline-none"
          />
        </div>
      </div>

      {/* Log Table */}
      <div className="glass-card border border-[#2A2A2A] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#ECECEC]">
            <thead className="bg-[#1D1D1D] text-[10px] uppercase text-[#888888] border-b border-[#2A2A2A]">
              <tr>
                <th className="p-4">รหัส Log</th>
                <th className="p-4">ประเภทการกระทำ</th>
                <th className="p-4">รายละเอียด</th>
                <th className="p-4">ผู้ดำเนินการ</th>
                <th className="p-4">วัน-เวลา</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A]">
              {filtered.map((log: any) => (
                <tr key={log.id} className="hover:bg-[#1D1D1D]/40 transition-colors">
                  <td className="p-4 font-mono text-[#888888]">#{log.id}</td>
                  <td className="p-4">
                    <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40 text-[9px]">
                      {log.action_type || log.action || "เหตุการณ์"}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-white">
                    {log.title || log.item_name || log.vehicle_name} - {log.description || log.details || log.note}
                  </td>
                  <td className="p-4 text-[#C8A24C]">{log.actor_name || "ระบบอัตโนมัติ"}</td>
                  <td className="p-4 text-[#888888]">
                    {new Date(log.created_at).toLocaleString("th-TH")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
