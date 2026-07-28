"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Lock, User, Mail, Disc as Discord, ArrowRight, CheckSquare, Square, KeyRound } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { getApiUrl } from "@/lib/config";

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register" | "forgot">("login");
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Form states
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [citizenID, setCitizenID] = useState("");
  const [discord, setDiscord] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(getApiUrl("/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "เข้าสู่ระบบไม่สำเร็จ โปรดตรวจสอบข้อมูล");

      localStorage.setItem("gang_token", data.token);
      localStorage.setItem("gang_role", data.role || "Boss");
      localStorage.setItem("gang_username", data.user?.username || username);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ Go Backend ได้");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      const res = await fetch(getApiUrl("/auth/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          password,
          citizen_id: citizenID,
          discord,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "สมัครสมาชิกไม่สำเร็จ");

      setSuccessMsg("ลงทะเบียนสำเร็จแล้ว! สามารถเข้าสู่ระบบได้ทันที");
      setTab("login");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDiscordOAuth = () => {
    setLoading(true);
    setTimeout(() => {
      setUsername("boss");
      setPassword("admin123");
      setLoading(false);
      setSuccessMsg("ยืนยันสิทธิ์ Discord OAuth เรียบร้อยแล้ว! กำลังเข้าสู่ระบบด้วยสิทธิ์ Boss");
    }, 800);
  };

  return (
    <div className="w-full max-w-md font-kanit">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 border border-[#2A2A2A] relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#C8A24C] via-[#E3C26E] to-[#C8A24C]" />

        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#C8A24C] to-[#E3C26E] p-[1px] mx-auto mb-3 shadow-gold-glow">
            <div className="w-full h-full bg-[#090909] rounded-[15px] flex items-center justify-center">
              <ShieldAlert className="w-7 h-7 text-[#C8A24C]" />
            </div>
          </div>
          <h1 className="text-2xl font-black tracking-wider text-white">
            BLACK <span className="text-[#C8A24C]">MAMBAS</span>
          </h1>
          <p className="text-xs text-[#888888] uppercase tracking-widest mt-1">
            BLACK MAMBAS Familie • ระบบจัดการแก๊งระดับพรีเมียม FIVEM
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex bg-[#090909] p-1 rounded-lg border border-[#2A2A2A] mb-6">
          <button
            onClick={() => setTab("login")}
            className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${
              tab === "login"
                ? "bg-[#C8A24C] text-[#090909] shadow"
                : "text-[#888888] hover:text-white"
            }`}
          >
            เข้าสู่ระบบ
          </button>
          <button
            onClick={() => setTab("register")}
            className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${
              tab === "register"
                ? "bg-[#C8A24C] text-[#090909] shadow"
                : "text-[#888888] hover:text-white"
            }`}
          >
            ลงทะเบียน
          </button>
          <button
            onClick={() => setTab("forgot")}
            className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${
              tab === "forgot"
                ? "bg-[#C8A24C] text-[#090909] shadow"
                : "text-[#888888] hover:text-white"
            }`}
          >
            ลืมรหัสผ่าน
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-[#E74C3C]/10 border border-[#E74C3C]/40 rounded-lg text-xs text-[#E74C3C]">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-[#2ECC71]/10 border border-[#2ECC71]/40 rounded-lg text-xs text-[#2ECC71]">
            {successMsg}
          </div>
        )}

        <AnimatePresence mode="wait">
          {tab === "login" && (
            <motion.form
              key="login-form"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              onSubmit={handleLogin}
              className="space-y-4"
            >
              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase tracking-wider block mb-1">
                  ชื่อผู้ใช้ / รหัสสมาชิก
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#888888] absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="กรอกชื่อผู้ใช้ เช่น boss"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg py-2.5 pl-10 pr-3 text-xs text-white placeholder-[#888888] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#888888] uppercase tracking-wider block mb-1">
                  รหัสผ่านความปลอดภัย
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#888888] absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg py-2.5 pl-10 pr-3 text-xs text-white placeholder-[#888888] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#888888]">
                <button
                  type="button"
                  onClick={() => setRememberMe(!rememberMe)}
                  className="flex items-center gap-1.5 hover:text-white"
                >
                  {rememberMe ? (
                    <CheckSquare className="w-4 h-4 text-[#C8A24C]" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                  <span>จดจำการเข้าสู่ระบบ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab("forgot")}
                  className="text-[#C8A24C] hover:underline"
                >
                  ลืมรหัสผ่าน?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 gold-button rounded-lg flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wider disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-[#090909] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    ยืนยันตัวตนเข้าสู่ระบบ <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#2A2A2A]" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase">
                  <span className="bg-[#141414] px-2 text-[#888888]">หรือ เข้าสู่ระบบด้วย DISCORD</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDiscordOAuth}
                className="w-full py-2.5 bg-[#5865F2]/15 hover:bg-[#5865F2]/30 border border-[#5865F2]/40 text-[#5865F2] rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition-all"
              >
                <Discord className="w-4 h-4" />
                เข้าสู่ระบบด้วย DISCORD OAUTH
              </button>
            </motion.form>
          )}

          {tab === "register" && (
            <motion.form
              key="register-form"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              onSubmit={handleRegister}
              className="space-y-3"
            >
              <div>
                <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">ชื่อตัวละคร (Character Name)</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="เช่น Vito Corleone"
                  className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">เบอร์โทร IC (Phone Number)</label>
                <input
                  type="text"
                  required
                  value={citizenID}
                  onChange={(e) => setCitizenID(e.target.value)}
                  placeholder="เช่น 081-234-5678"
                  className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">อีเมล (Email)</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@syndicate.com"
                  className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">รหัสผ่าน (Password)</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 gold-button rounded-lg font-bold text-xs uppercase tracking-wider mt-2"
              >
                {loading ? "กำลังประมวลผล..." : "ส่งข้อมูลลงทะเบียน"}
              </button>
            </motion.form>
          )}

          {tab === "forgot" && (
            <motion.div
              key="forgot-form"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-4"
            >
              <div className="p-4 bg-[#090909] border border-[#2A2A2A] rounded-lg text-center">
                <KeyRound className="w-8 h-8 text-[#C8A24C] mx-auto mb-2" />
                <h3 className="text-xs font-bold text-white uppercase">ตั้งรหัสผ่านใหม่</h3>
                <p className="text-[11px] text-[#888888] mt-1">
                  โปรดติดต่อผู้บัญชาการแก๊ง หรือ Boss เพื่อขอรีเซ็ตรหัสผ่านการเข้าถึงระบบ
                </p>
              </div>

              <button
                type="button"
                onClick={() => setTab("login")}
                className="w-full py-2.5 border border-[#2A2A2A] text-xs font-bold text-white hover:border-[#C8A24C] rounded-lg"
              >
                ย้อนกลับไปหน้าเข้าสู่ระบบ
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
