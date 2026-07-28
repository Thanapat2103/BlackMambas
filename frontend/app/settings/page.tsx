"use client";

import React, { useEffect, useState } from "react";
import { User, Shield, Disc as Discord, KeyRound, Save, CheckCircle2, Mail, Camera, FileText, Phone } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/components/Toast";
import { getApiUrl } from "@/lib/config";

export default function SettingsPage() {
  const { showToast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Profile Form States
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [avatar, setAvatar] = useState("");
  const [citizenId, setCitizenId] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [roleName, setRoleName] = useState("Member");
  const [codeName, setCodeName] = useState("");

  // Password States
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    setMounted(true);
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("gang_token") || "" : "";
      if (!token) return;
      const res = await fetch(getApiUrl("/auth/me"), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUsername(data.username || "");
        setEmail(data.email || "");
        setAvatar(data.avatar || data.member?.avatar || "");
        setCitizenId(data.citizen_id || data.member?.citizen_id || "");
        setDiscordId(data.discord_id || "");
        setName(data.member?.name || data.username || "");
        setRoleName(data.member?.role?.name || localStorage.getItem("gang_role") || "Member");
        setCodeName(data.member?.code_name || "BLACK-MAMBA");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      showToast("danger", "รหัสผ่านไม่ตรงกัน", "กรุณาตรวจสอบการยืนยันรหัสผ่านใหม่อีกครั้ง");
      return;
    }

    setLoading(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("gang_token") || "" : "";
      const res = await fetch(getApiUrl("/auth/me"), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
          avatar,
          email,
          citizen_id: citizenId,
          discord_id: discordId,
          new_password: newPassword || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSaveSuccess(true);
        setNewPassword("");
        setConfirmPassword("");
        showToast("success", "บันทึกโปรไฟล์สำเร็จ", "อัปเดตข้อมูลส่วนตัวของคุณเรียบร้อยแล้ว");
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", data.error || "ไม่สามารถอัปเดตข้อมูลได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้");
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return <div className="min-h-[60vh] font-kanit p-6" />;

  return (
    <div className="space-y-6 font-kanit pb-10">
      {/* Page Header */}
      <div className="bg-[#141414] p-6 rounded-xl border border-[#2A2A2A]">
        <div className="flex items-center gap-2 mb-1">
          <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40">
            การจัดการข้อมูลส่วนตัว
          </span>
          <span className="text-xs text-[#888888]">PERSONAL PROFILE SETTINGS</span>
        </div>
        <h1 className="text-2xl font-black tracking-wide text-white">
          การตั้งค่าโปรไฟล์ <span className="text-[#C8A24C]">ตัวเอง</span>
        </h1>
        <p className="text-xs text-[#888888]">
          จัดการชื่อนามสมมติ อวาตาร์โปรไฟล์ รหัสผ่านประจำตัว และช่องทางการติดต่อของคุณในศูนย์บัญชาการแก๊ง
        </p>
      </div>

      {saveSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-[#2ECC71]/10 border border-[#2ECC71]/40 rounded-xl text-xs text-[#2ECC71] flex items-center gap-2 font-bold"
        >
          <CheckCircle2 className="w-5 h-5" /> อัปเดตข้อมูลโปรไฟล์ส่วนตัวเรียบร้อยแล้ว!
        </motion.div>
      )}

      <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Avatar Preview & Rank */}
        <div className="glass-card p-6 border border-[#2A2A2A] space-y-6 text-center flex flex-col items-center justify-center">
          <div className="relative group">
            <div className="w-32 h-32 rounded-2xl bg-[#090909] border-2 border-[#C8A24C]/60 p-1 shadow-gold-glow overflow-hidden">
              <img
                src={avatar || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop"}
                alt="Profile Avatar"
                className="w-full h-full object-cover rounded-xl"
              />
            </div>
            <div className="absolute inset-0 bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1 pointer-events-none">
              <Camera className="w-6 h-6 text-[#C8A24C]" />
              <span className="text-[10px] font-bold">เปลี่ยนรูปอวาตาร์</span>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-black text-white tracking-wide">{name || username || "สมาชิกแก๊ง"}</h2>
            <div className="flex items-center justify-center gap-2">
              <span className="hud-pill bg-[#C8A24C] text-[#090909] text-[10px] font-black px-2.5 py-0.5">
                {roleName}
              </span>
              <span className="text-xs text-[#888888] font-mono">{codeName}</span>
            </div>
            <p className="text-[11px] text-[#888888] font-mono mt-1">USERNAME: @{username}</p>
          </div>

          <div className="w-full pt-4 border-t border-[#2A2A2A] text-left space-y-3">
            <div>
              <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                ลิงก์อวาตาร์โปรไฟล์ (Avatar Image URL)
              </label>
              <input
                type="text"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none font-mono"
              />
            </div>
          </div>
        </div>

        {/* Right Columns: Personal Details & Password */}
        <div className="lg:col-span-2 space-y-6">
          {/* General Information */}
          <div className="glass-card p-6 border border-[#2A2A2A] space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 mb-2 border-b border-[#2A2A2A] pb-3">
              <User className="w-4 h-4 text-[#C8A24C]" /> ข้อมูลระบุตัวตนสมาชิก (Personal Identity)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                  ชื่อนามสมมติ / ฉายาในแก๊ง (Display Name)
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="เช่น Vito 'El Jefe' Corleone"
                  className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                  อีเมลประจำตัว (Email Address)
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#888888] absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@gangledger.com"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 pl-9 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                  เบอร์โทร IC (Phone Number)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#888888] absolute left-3 top-3" />
                  <input
                    type="text"
                    value={citizenId}
                    onChange={(e) => setCitizenId(e.target.value)}
                    placeholder="เช่น 081-234-5678"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 pl-9 text-xs text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                  DISCORD ID / HANDLE
                </label>
                <div className="relative">
                  <Discord className="w-4 h-4 text-[#5865F2] absolute left-3 top-3" />
                  <input
                    type="text"
                    value={discordId}
                    onChange={(e) => setDiscordId(e.target.value)}
                    placeholder="เช่น username#1234 หรือ discord_user"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 pl-9 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Security & Password */}
          <div className="glass-card p-6 border border-[#2A2A2A] space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 mb-2 border-b border-[#2A2A2A] pb-3">
              <KeyRound className="w-4 h-4 text-[#E74C3C]" /> ความปลอดภัย & เปลี่ยนรหัสผ่าน (Change Password)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                  รหัสผ่านใหม่ (New Password)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="เว้นว่างไว้หากไม่ต้องการเปลี่ยน"
                  className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                  ยืนยันรหัสผ่านใหม่ (Confirm New Password)
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                  className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="hud-button flex items-center gap-2 px-6 py-3 text-xs font-bold uppercase tracking-wider disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {loading ? "กำลังบันทึกข้อมูล..." : "บันทึกโปรไฟล์ตัวเอง"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
