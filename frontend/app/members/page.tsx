"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Shield,
  Search,
  ArrowUp,
  ArrowDown,
  UserX,
  Crown
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/Toast";
import { isRoleAllowed } from "@/lib/auth";
import ConfirmModal from "@/components/ConfirmModal";

export default function MembersPage() {
  const { showToast } = useToast();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  // Delete Confirm Modal State
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: number | null; name: string }>({
    isOpen: false,
    id: null,
    name: "",
  });

  // Form
  const [name, setName] = useState("");
  const [citizenID, setCitizenID] = useState("");
  const [discord, setDiscord] = useState("");
  const [steamHex, setSteamHex] = useState("");

  const [roles, setRoles] = useState<any[]>([]);

  const fetchMembers = async () => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch("http://localhost:8080/api/v1/members", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setMembers(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch("http://localhost:8080/api/v1/roles", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setRoles(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchMembers();
    fetchRoles();

    const ws = new WebSocket("ws://localhost:8080/ws");
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.event === "MEMBER_UPDATE" || msg.event === "DASHBOARD_UPDATE") {
          fetchMembers();
        }
      } catch (err) {
        console.error("WS parse error:", err);
      }
    };

    return () => {
      ws.close();
    };
  }, []);

  const handleRoleChange = async (memberID: number, roleID: number, memberName: string) => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(`http://localhost:8080/api/v1/members/${memberID}/role`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role_id: Number(roleID) }),
      });
      if (res.ok) {
        fetchMembers();
        showToast("success", "เปลี่ยนยศในฐานข้อมูลสำเร็จ", `อัปเดตยศของ ${memberName} ใน Database เรียบร้อยแล้ว`);
      } else {
        showToast("danger", "สิทธิ์ไม่เพียงพอ", "เฉพาะหัวหน้าแก๊ง (Boss) เท่านั้นที่มีสิทธิ์เปลี่ยนยศตำแหน่ง");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถอัปเดตยศเข้าฐานข้อมูลได้");
    }
  };

  const handlePromote = async (id: number, memberName: string) => {
    const token = localStorage.getItem("gang_token") || "";
    const res = await fetch(`http://localhost:8080/api/v1/members/${id}/promote`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      fetchMembers();
      showToast("success", "เลื่อนขั้นยศสำเร็จ", `เลื่อนขั้นยศสมาชิก ${memberName} เรียบร้อยแล้ว`);
    } else {
      showToast("danger", "สิทธิ์ไม่เพียงพอ", "เฉพาะหัวหน้าแก๊ง (Boss) เท่านั้นที่มีสิทธิ์เลื่อนขั้นยศสมาชิก");
    }
  };

  const handleDemote = async (id: number, memberName: string) => {
    const token = localStorage.getItem("gang_token") || "";
    const res = await fetch(`http://localhost:8080/api/v1/members/${id}/demote`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      fetchMembers();
      showToast("warning", "ลดขั้นยศสำเร็จ", `ปรับลดขั้นยศสมาชิก ${memberName} เรียบร้อยแล้ว`);
    } else {
      showToast("danger", "สิทธิ์ไม่เพียงพอ", "เฉพาะหัวหน้าแก๊ง (Boss) เท่านั้นที่มีสิทธิ์ปรับลดขั้นยศสมาชิก");
    }
  };

  const handleDelete = (id: number, memberName: string) => {
    setDeleteConfirm({ isOpen: true, id, name: memberName });
  };

  const executeDeleteMember = async () => {
    if (!deleteConfirm.id) return;
    const token = localStorage.getItem("gang_token") || "";
    const res = await fetch(`http://localhost:8080/api/v1/members/${deleteConfirm.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      fetchMembers();
      showToast("danger", "ไล่ออกจากแก๊งสำเร็จ", `ปลดคุณสมบัติสมาชิก ${deleteConfirm.name} ออกจากแก๊งแล้ว`);
    } else {
      showToast("danger", "สิทธิ์ไม่เพียงพอ", "เฉพาะหัวหน้าแก๊ง (Boss) เท่านั้นที่มีสิทธิ์ขับไล่สมาชิกออกจากแก๊ง");
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("gang_token") || "";
    const res = await fetch("http://localhost:8080/api/v1/members", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        character_name: name,
        citizen_id: citizenID,
        discord,
        steam_hex: steamHex,
        role_id: 8,
        avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop",
      }),
    });
    if (res.ok) {
      setShowAddModal(false);
      setName("");
      setCitizenID("");
      fetchMembers();
      showToast("success", "บรรจุสมาชิกสำเร็จ", `รับ ${name} เข้าเป็นสมาชิกใหม่ของแก๊งเรียบร้อย`);
    } else {
      showToast("danger", "บรรจุไม่สำเร็จ", "มีสมาชิกที่มีเบอร์โทรนี้อยู่แล้วในระบบ");
    }
  };

  const filtered = members.filter(
    (m) =>
      m.character_name?.toLowerCase().includes(search.toLowerCase()) ||
      m.citizen_id?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 font-kanit pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#141414] p-6 rounded-xl border border-[#2A2A2A]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40">
              การบริหารจัดการบุคลากร
            </span>
            <span className="text-xs text-[#888888]">ยศ สิทธิ์ และการบังคับบัญชา</span>
          </div>
          <h1 className="text-2xl font-black tracking-wide text-white">
            ทำเนียบสมาชิก <span className="text-[#C8A24C]">และลำดับยศแก๊ง</span>
          </h1>
          <p className="text-xs text-[#888888]">
            จัดการยศแก๊ง สิทธิ์การใช้งาน เบอร์โทรศัพท์ สถิติการฝากเงิน และเงินเดือนสมาชิก
          </p>
        </div>

        {isRoleAllowed(["Boss", "Miniboss"]) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2.5 gold-button rounded-lg text-xs font-bold flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> เพิ่มสมาชิกใหม่
          </button>
        )}
      </div>

      {/* Roster Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((member) => (
          <motion.div
            key={member.id}
            whileHover={{ y: -2 }}
            className="glass-card p-5 border border-[#2A2A2A] relative overflow-hidden"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#1D1D1D] border border-[#C8A24C]/40 overflow-hidden">
                  <img src={member.avatar} alt="Avatar" className="w-full h-full object-cover" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    {member.character_name}
                    {member.role?.name === "Boss" && <Crown className="w-3.5 h-3.5 text-[#C8A24C]" />}
                  </h3>
                  <p className="text-[10px] text-[#888888] font-mono">เบอร์โทร: {member.citizen_id}</p>
                </div>
              </div>

              <span
                className="hud-pill font-black text-[9px]"
                style={{
                  backgroundColor: `${member.role?.badge_color || "#C8A24C"}20`,
                  color: member.role?.badge_color || "#C8A24C",
                  borderColor: `${member.role?.badge_color || "#C8A24C"}50`,
                  borderWidth: "1px",
                }}
              >
                {member.role?.name === "Boss"
                  ? "Boss (หัวหน้าใหญ่)"
                  : member.role?.name === "Miniboss"
                  ? "Miniboss (รองหัวหน้า)"
                  : "Leader (สมาชิก)"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs mb-4 bg-[#090909] p-3 rounded-lg border border-[#2A2A2A]">
              <div>
                <span className="text-[#888888] text-[9px] block">ยอดเงินสะสมเข้าแก๊ง</span>
                <span className="font-bold text-[#2ECC71]">
                  ${member.contribution?.toLocaleString() || "0"}
                </span>
              </div>
              <div>
                <span className="text-[#888888] text-[9px] block">อัตราเงินเดือน</span>
                <span className="font-bold text-[#C8A24C]">
                  ${member.salary?.toLocaleString() || "0"}/สัปดาห์
                </span>
              </div>
            </div>

            <div className="text-[10px] text-[#888888] space-y-1 mb-4">
              <p>Discord: <span className="text-white font-mono">{member.discord || "ไม่ระบุ"}</span></p>
              <p>Steam Hex: <span className="text-white font-mono">{member.steam_hex || "ไม่ระบุ"}</span></p>
            </div>

            {isRoleAllowed(["Boss"]) && (
              <div className="pt-3 border-t border-[#2A2A2A] space-y-2">
                <div className="flex items-center justify-between gap-2 bg-[#090909] p-1.5 rounded border border-[#2A2A2A]">
                  <span className="text-[10px] text-[#888888] font-bold">กำหนด Role DB:</span>
                  <select
                    value={member.role_id || ""}
                    onChange={(e) => handleRoleChange(member.id, Number(e.target.value), member.character_name)}
                    className="bg-[#141414] text-[#C8A24C] border border-[#C8A24C]/40 rounded text-[10px] font-bold px-2 py-1 focus:outline-none"
                  >
                    {roles
                      .filter((r) => r.name !== "Recruit" && r.name !== "Member")
                      .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name === "Boss"
                          ? "Boss (หัวหน้าใหญ่)"
                          : r.name === "Miniboss"
                          ? "Miniboss (รองหัวหน้า)"
                          : "Leader (สมาชิก)"}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handlePromote(member.id, member.character_name)}
                      title="เลื่อนขั้นยศ"
                      className="px-2 py-1 bg-[#2ECC71]/10 text-[#2ECC71] rounded hover:bg-[#2ECC71]/20 border border-[#2ECC71]/30 text-[10px] font-bold flex items-center gap-1"
                    >
                      <ArrowUp className="w-3.5 h-3.5" /> เลื่อนยศ
                    </button>
                    <button
                      onClick={() => handleDemote(member.id, member.character_name)}
                      title="ลดขั้นยศ"
                      className="px-2 py-1 bg-[#F39C12]/10 text-[#F39C12] rounded hover:bg-[#F39C12]/20 border border-[#F39C12]/30 text-[10px] font-bold flex items-center gap-1"
                    >
                      <ArrowDown className="w-3.5 h-3.5" /> ลดยศ
                    </button>
                  </div>

                  <button
                    onClick={() => handleDelete(member.id, member.character_name)}
                    className="px-2.5 py-1 bg-[#E74C3C]/10 text-[#E74C3C] hover:bg-[#E74C3C]/20 border border-[#E74C3C]/30 rounded text-[10px] font-bold flex items-center gap-1"
                  >
                    <UserX className="w-3 h-3" /> ไล่ออก
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Add Member Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#141414] border border-[#C8A24C]/40 rounded-xl p-6 shadow-2xl"
            >
              <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-1 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-[#C8A24C]" /> บรรจุสมาชิกใหม่เข้าแก๊ง
              </h2>
              <p className="text-xs text-[#888888] mb-4">
                ลงทะเบียนสมาชิกใหม่เข้าสู่ระบบฐานข้อมูลแก๊ง
              </p>

              <form onSubmit={handleAddMember} className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    ชื่อตัวละคร (IC Name)
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="เช่น Antonio Montana"
                    className="w-full bg-[#090909] border border-[#2A2A2A] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    เบอร์โทร IC (Phone Number)
                  </label>
                  <input
                    type="text"
                    required
                    value={citizenID}
                    onChange={(e) => setCitizenID(e.target.value)}
                    placeholder="เช่น 081-234-5678"
                    className="w-full bg-[#090909] border border-[#2A2A2A] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    Discord Tag
                  </label>
                  <input
                    type="text"
                    value={discord}
                    onChange={(e) => setDiscord(e.target.value)}
                    placeholder="Tony#1234"
                    className="w-full bg-[#090909] border border-[#2A2A2A] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    Steam Hex ID
                  </label>
                  <input
                    type="text"
                    value={steamHex}
                    onChange={(e) => setSteamHex(e.target.value)}
                    placeholder="1100001..."
                    className="w-full bg-[#090909] border border-[#2A2A2A] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="flex-1 py-2.5 border border-[#2A2A2A] rounded-lg text-xs font-bold text-[#888888]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 gold-button rounded-lg text-xs font-bold uppercase"
                  >
                    ยืนยันการบรรจุสมาชิก
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Confirm Modal for Member Deletion */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: null, name: "" })}
        onConfirm={executeDeleteMember}
        title="ยืนยันการขับไล่สมาชิกออกจากแก๊ง"
        description={`คุณแน่ใจหรือไม่ว่าต้องการขับไล่สมาชิก "${deleteConfirm.name}" ออกจากทำเนียบแก๊งอย่างถาวร?`}
        confirmText="ยืนยันการขับไล่"
        cancelText="ยกเลิก"
      />
    </div>
  );
}
