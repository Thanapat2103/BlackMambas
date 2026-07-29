"use client";

import React, { useEffect, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Users,
  Search,
  RotateCcw,
  Image as ImageIcon,
  ExternalLink,
  Wallet,
  Info,
  ShieldCheck
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/Toast";
import { isRoleAllowed } from "@/lib/auth";
import ConfirmModal from "@/components/ConfirmModal";
import { getApiUrl, getWsUrl } from "@/lib/config";

export default function WeeklyDuesPage() {
  const { showToast } = useToast();
  const [duesData, setDuesData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<"ALL" | "Paid" | "Unpaid">("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // Slip Fullview Modal
  const [selectedSlip, setSelectedSlip] = useState<{ isOpen: boolean; url: string; title: string } | null>(null);

  // Reset Confirmation Modal
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  const fetchDues = async () => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(getApiUrl("/dues"), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setDuesData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDues();

    const ws = new WebSocket(getWsUrl());
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.event === "DUES_UPDATE" || msg.event === "DASHBOARD_UPDATE" || msg.event === "MONEY_UPDATE") {
          fetchDues();
        }
      } catch (err) {
        console.error("WS parse error:", err);
      }
    };

    return () => {
      ws.close();
    };
  }, []);

  const handleToggleStatus = async (memberID: number, newStatus: "Paid" | "Unpaid", memberName: string) => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(getApiUrl("/dues/toggle"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          member_id: memberID,
          status: newStatus,
        }),
      });

      if (res.ok) {
        fetchDues();
        showToast(
          "success",
          "อัปเดตสถานะสำเร็จ",
          `ปรับสถานะการส่งเงินของ ${memberName} เป็น ${newStatus === "Paid" ? "ส่งแล้ว" : "ยังไม่ส่ง"} เรียบร้อยแล้ว`
        );
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", "สิทธิ์ไม่เพียงพอ หรือไม่สามารถอัปเดตได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "โปรดตรวจสอบการเชื่อมต่อเซิร์ฟเวอร์");
    }
  };

  const handleResetWeek = async () => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(getApiUrl("/dues/reset"), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setIsResetConfirmOpen(false);
        fetchDues();
        showToast("warning", "เริ่มสัปดาห์ใหม่สำเร็จ", "รีเซ็ตสถานะทุกคนเป็น 'ยังไม่ได้ส่งเงิน' สำหรับสัปดาห์ใหม่เรียบร้อยแล้ว");
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", "เฉพาะ Boss เท่านั้นที่มีสิทธิ์รีเซ็ตสัปดาห์ใหม่");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "โปรดตรวจสอบการเชื่อมต่อเซิร์ฟเวอร์");
    }
  };

  const duesList = duesData?.dues_list || [];

  const filteredList = duesList.filter((m: any) => {
    const matchesFilter = filterStatus === "ALL" || m.status === filterStatus;
    const matchesSearch =
      m.character_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.citizen_id?.includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-card border border-[#C8A24C]/40 p-6 rounded-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 z-10 relative">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="hud-pill bg-[#C8A24C]/20 text-[#C8A24C] border border-[#C8A24C]/40 text-[10px]">
                สัปดาห์ที่ {duesData?.week_number || "-"} / ปี {duesData?.year || "-"}
              </span>
              <span className="hud-pill bg-[#2ECC71]/20 text-[#2ECC71] border border-[#2ECC71]/40 text-[10px]">
                ยอดบังคับส่ง $30,000 / คน
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-wider flex items-center gap-2">
              <CalendarCheck className="w-7 h-7 text-[#C8A24C]" /> เช็คชื่อส่งเงินประจำสัปดาห์ ($30,000)
            </h1>
            <p className="text-xs text-[#888888] mt-1">
              ตารางแสดงสถานะการส่งเงินค่าต๋งแก๊งประจำสัปดาห์ของสมาชิกทุกคน
            </p>
          </div>

          {isRoleAllowed(["Boss"]) && (
            <button
              onClick={() => setIsResetConfirmOpen(true)}
              className="px-4 py-2.5 bg-[#E74C3C]/15 hover:bg-[#E74C3C]/30 text-[#E74C3C] border border-[#E74C3C]/40 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              <RotateCcw className="w-4 h-4" /> เริ่มสัปดาห์ใหม่ (Reset สัปดาห์นี้)
            </button>
          )}
        </div>
      </div>

      {/* Automatic Sync Info Banner */}
      <div className="bg-[#141414] border border-[#C8A24C]/30 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#C8A24C] shrink-0 mt-0.5" />
        <div className="text-xs text-[#CCCCCC]">
          <p className="font-bold text-white mb-0.5">💡 ระบบเชื่อมโยงการอนุมัติอัตโนมัติ (Auto-Sync):</p>
          <p className="text-[#A0A0A0]">
            เมื่อสมาชิกทำรายการฝากเงิน $30,000 เข้าตู้เซฟกลางในหน้า <span className="text-[#C8A24C] font-bold">ระบบการเงิน (/finance)</span> และได้รับการอนุมัติเรียบร้อยแล้ว 
            ระบบจะอัปเดตสถานะของสมาชิกคนนั้นในหน้านี้เป็น <span className="text-[#2ECC71] font-bold">"ส่งแล้ว ✅"</span> โดยอัตโนมัติทันที
          </p>
        </div>
      </div>

      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-card border border-[#2A2A2A] p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-[#888888] uppercase tracking-wider">สมาชิกทั้งหมด</p>
            <p className="text-xl font-bold text-white mt-1">{duesData?.total_members || 0} คน</p>
          </div>
          <div className="w-10 h-10 bg-[#1D1D1D] border border-[#2A2A2A] rounded-xl flex items-center justify-center">
            <Users className="w-5 h-5 text-[#888888]" />
          </div>
        </div>

        <div className="glass-card border border-[#2ECC71]/40 p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-[#888888] uppercase tracking-wider">ส่งเงินแล้ว (Paid)</p>
            <p className="text-xl font-bold text-[#2ECC71] mt-1">{duesData?.paid_count || 0} คน</p>
          </div>
          <div className="w-10 h-10 bg-[#2ECC71]/15 border border-[#2ECC71]/40 rounded-xl flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5 text-[#2ECC71]" />
          </div>
        </div>

        <div className="glass-card border border-[#E74C3C]/40 p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-[#888888] uppercase tracking-wider">ค้างส่ง (Unpaid)</p>
            <p className="text-xl font-bold text-[#E74C3C] mt-1">{duesData?.unpaid_count || 0} คน</p>
          </div>
          <div className="w-10 h-10 bg-[#E74C3C]/15 border border-[#E74C3C]/40 rounded-xl flex items-center justify-center">
            <XCircle className="w-5 h-5 text-[#E74C3C]" />
          </div>
        </div>

        <div className="glass-card border border-[#C8A24C]/40 p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold text-[#888888] uppercase tracking-wider">ยอดเงินรวมที่จัดเก็บได้</p>
            <p className="text-xl font-bold text-[#C8A24C] mt-1">
              ${(duesData?.total_collected || 0).toLocaleString()}
            </p>
          </div>
          <div className="w-10 h-10 bg-[#C8A24C]/15 border border-[#C8A24C]/40 rounded-xl flex items-center justify-center">
            <Wallet className="w-5 h-5 text-[#C8A24C]" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-[#141414] p-4 rounded-xl border border-[#2A2A2A]">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#888888]" />
          <input
            type="text"
            placeholder="ค้นหาชื่อสมาชิก / เบอร์โทรศัพท์..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#090909] border border-[#2A2A2A] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-[#888888] focus:border-[#C8A24C] focus:outline-none"
          />
        </div>

        <div className="flex bg-[#090909] p-1 rounded-lg border border-[#2A2A2A] w-full md:w-auto justify-center">
          {[
            { label: `ทั้งหมด (${duesList.length})`, val: "ALL" },
            { label: `ส่งแล้ว (${duesData?.paid_count || 0})`, val: "Paid" },
            { label: `ยังไม่ส่ง (${duesData?.unpaid_count || 0})`, val: "Unpaid" },
          ].map((f) => (
            <button
              key={f.val}
              onClick={() => setFilterStatus(f.val as any)}
              className={`px-4 py-1.5 text-xs font-bold rounded-md transition-all ${
                filterStatus === f.val
                  ? "bg-[#C8A24C] text-[#090909] shadow-md"
                  : "text-[#888888] hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dues Status Table */}
      <div className="glass-card border border-[#2A2A2A] overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#ECECEC]">
            <thead className="bg-[#1D1D1D] text-[10px] uppercase tracking-wider text-[#888888] border-b border-[#2A2A2A]">
              <tr>
                <th className="p-4">สมาชิก</th>
                <th className="p-4">ยศตำแหน่ง</th>
                <th className="p-4">เบอร์โทรศัพท์ IC</th>
                <th className="p-4">ยอดบังคับส่ง</th>
                <th className="p-4">สถานะการส่งเงินสัปดาห์นี้</th>
                <th className="p-4">หลักฐานสลิป</th>
                <th className="p-4">วันที่อนุมัติ / ส่งเงิน</th>
                {isRoleAllowed(["Boss", "Miniboss"]) && <th className="p-4 text-right">ปรับเปลี่ยนสถานะ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A]">
              {filteredList.map((m: any) => (
                <tr key={m.member_id} className="hover:bg-[#1D1D1D]/40 transition-colors">
                  {/* Member Avatar & Name */}
                  <td className="p-4 flex items-center gap-3">
                    <img
                      src={m.avatar || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop"}
                      alt={m.character_name}
                      className="w-9 h-9 rounded-full object-cover border border-[#2A2A2A]"
                    />
                    <div>
                      <p className="font-bold text-white text-xs">{m.character_name}</p>
                      <p className="text-[10px] text-[#888888]">ID: #{m.member_id}</p>
                    </div>
                  </td>

                  {/* Role Badge */}
                  <td className="p-4">
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-bold border"
                      style={{
                        backgroundColor: `${m.role?.badge_color || "#888888"}20`,
                        color: m.role?.badge_color || "#888888",
                        borderColor: `${m.role?.badge_color || "#888888"}50`,
                      }}
                    >
                      {m.role?.name || "Member"}
                    </span>
                  </td>

                  {/* Citizen ID */}
                  <td className="p-4 font-mono text-[#888888]">{m.citizen_id}</td>

                  {/* Mandatory Amount */}
                  <td className="p-4 font-bold text-[#C8A24C]">$30,000</td>

                  {/* Status Badge */}
                  <td className="p-4">
                    {m.status === "Paid" ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#2ECC71]/15 text-[#2ECC71] border border-[#2ECC71]/40 rounded-full font-bold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> ส่งเงินแล้ว ✅ ($30,000)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#E74C3C]/15 text-[#E74C3C] border border-[#E74C3C]/40 rounded-full font-bold text-[11px]">
                        <XCircle className="w-3.5 h-3.5" /> ยังไม่ได้ส่งเงิน ❌
                      </span>
                    )}
                  </td>

                  {/* Slip Preview Button */}
                  <td className="p-4">
                    {m.proof_image ? (
                      <button
                        onClick={() =>
                          setSelectedSlip({
                            isOpen: true,
                            url: m.proof_image,
                            title: `สลิปส่งเงินค่าต๋ง - ${m.character_name} ($30,000)`,
                          })
                        }
                        className="flex items-center gap-1 px-2.5 py-1 bg-[#C8A24C]/15 hover:bg-[#C8A24C]/30 text-[#C8A24C] border border-[#C8A24C]/40 rounded text-[10px] font-bold"
                      >
                        <ImageIcon className="w-3.5 h-3.5" /> ดูสลิป
                      </button>
                    ) : (
                      <span className="text-[10px] text-[#666666] italic">ไม่มีสลิป</span>
                    )}
                  </td>

                  {/* Paid Date */}
                  <td className="p-4 text-[#888888] font-mono text-[11px]">
                    {m.paid_at ? new Date(m.paid_at).toLocaleString("th-TH") : "-"}
                  </td>

                  {/* Action Buttons for Boss / Miniboss */}
                  {isRoleAllowed(["Boss", "Miniboss"]) && (
                    <td className="p-4 text-right">
                      {m.status === "Unpaid" ? (
                        <button
                          onClick={() => handleToggleStatus(m.member_id, "Paid", m.character_name)}
                          className="px-3 py-1.5 bg-[#2ECC71]/15 text-[#2ECC71] border border-[#2ECC71]/40 hover:bg-[#2ECC71]/30 rounded-lg text-xs font-bold transition-all"
                        >
                          ปรับเป็นส่งแล้ว
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleStatus(m.member_id, "Unpaid", m.character_name)}
                          className="px-2.5 py-1 bg-[#E74C3C]/10 text-[#E74C3C] border border-[#E74C3C]/30 hover:bg-[#E74C3C]/20 rounded text-[10px] font-bold"
                        >
                          ปรับเป็นยังไม่ส่ง
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slip Preview Modal */}
      <AnimatePresence>
        {selectedSlip?.isOpen && (
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-xl bg-[#141414] border border-[#C8A24C]/40 rounded-xl p-6 shadow-2xl relative"
            >
              <button
                onClick={() => setSelectedSlip(null)}
                className="absolute top-4 right-4 text-[#888888] hover:text-white"
              >
                <XCircle className="w-6 h-6" />
              </button>
              <h3 className="text-base font-bold text-white mb-1 flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-[#C8A24C]" /> หลักฐานสลิปส่งเงินประจำสัปดาห์
              </h3>
              <p className="text-xs text-[#888888] mb-4">{selectedSlip.title}</p>

              <div className="bg-[#090909] border border-[#2A2A2A] rounded-lg p-2 flex items-center justify-center max-h-[65vh] overflow-hidden">
                <img
                  src={selectedSlip.url}
                  alt="สลิป"
                  className="max-h-[60vh] object-contain rounded"
                  onError={(e: any) => {
                    e.target.onerror = null;
                    e.target.src = "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&h=400&fit=crop";
                  }}
                />
              </div>

              <div className="mt-4 flex justify-between items-center">
                <a
                  href={selectedSlip.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-[#C8A24C] hover:underline flex items-center gap-1 font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> เปิดรูปเต็มในแท็บใหม่
                </a>
                <button
                  onClick={() => setSelectedSlip(null)}
                  className="px-4 py-2 bg-[#1D1D1D] hover:bg-[#2A2A2A] text-xs font-bold text-white rounded-lg border border-[#2A2A2A]"
                >
                  ปิดหน้าต่าง
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={isResetConfirmOpen}
        onClose={() => setIsResetConfirmOpen(false)}
        onConfirm={handleResetWeek}
        title="ยืนยันการเริ่มสัปดาห์ใหม่ (Reset ค่าต๋ง)"
        description="คุณแน่ใจหรือไม่ว่าต้องการเริ่มสัปดาห์ใหม่? ระบบจะทำการปรับสถานะการส่งเงินของสมาชิกทุกคนกลับเป็น 'ยังไม่ได้ส่งเงิน' เพื่อให้ทุกคนส่งเงินประจำสัปดาห์ใหม่สำหรับสัปดาห์นี้"
        confirmText="ยืนยันเริ่มสัปดาห์ใหม่"
        cancelText="ยกเลิก"
      />
    </div>
  );
}
