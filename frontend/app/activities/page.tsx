"use client";

import React, { useEffect, useState } from "react";
import { Activity, Clock, User, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";
import { isRoleAllowed } from "@/lib/auth";
import { getApiUrl } from "@/lib/config";

export default function ActivitiesPage() {
  const [mounted, setMounted] = useState(false);
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const token = localStorage.getItem("gang_token") || "";
        const res = await fetch(getApiUrl("/activities"), {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        setActivities(data || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchActivities();
  }, []);

  if (!mounted) return <div className="min-h-[60vh] font-kanit p-6" />;

  return (
    <div className="space-y-6 font-kanit pb-10">
      <div className="bg-[#141414] p-6 rounded-xl border border-[#2A2A2A]">
        <div className="flex items-center gap-2 mb-1">
          <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40">
            ระบบติดตามความเคลื่อนไหว
          </span>
          <span className="text-xs text-[#888888]">ลำดับเหตุการณ์ในองค์กร</span>
        </div>
        <h1 className="text-2xl font-black tracking-wide text-white">
          ประวัติกิจกรรม <span className="text-[#C8A24C]">และการปฏิบัติการแก๊ง</span>
        </h1>
        <p className="text-xs text-[#888888]">
          บันทึกเหตุการณ์เรียลไทม์ เช่น การฝากถอนเงินในคลัง เบิกอาวุธ เคลื่อนย้ายรถ และปรับยศสมาชิก
        </p>
      </div>

      <div className="glass-card p-6 border border-[#2A2A2A]">
        <div className="relative border-l-2 border-[#2A2A2A] ml-4 pl-6 space-y-6">
          {activities.map((act, index) => (
            <motion.div
              key={act.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="relative group"
            >
              {/* Timeline Bullet Dot */}
              <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-[#C8A24C] border-2 border-[#090909] group-hover:scale-125 transition-transform" />

              <div className="bg-[#090909] p-4 rounded-xl border border-[#2A2A2A] hover:border-[#C8A24C]/40 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40 text-[9px]">
                      {act.action_type === "Deposit" ? "ฝากเงิน" : act.action_type === "Item Added" ? "เพิ่มอาวุธ" : act.action_type === "Vehicle Stored" ? "จัดเก็บรถ" : act.action_type}
                    </span>
                    <h4 className="text-sm font-bold text-white">{act.title}</h4>
                  </div>
                  <span className="text-[10px] text-[#888888] font-mono flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#C8A24C]" />
                    {new Date(act.created_at).toLocaleString("th-TH")}
                  </span>
                </div>
                <p className="text-xs text-[#888888] mb-2">{act.description}</p>
                <div className="text-[10px] text-[#C8A24C] font-semibold flex items-center gap-1">
                  <User className="w-3 h-3" /> ผู้ดำเนินการ: {act.actor_name}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
