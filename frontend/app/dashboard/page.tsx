"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Users,
  Shield,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  CheckCircle2,
  RefreshCw
} from "lucide-react";
import { motion } from "framer-motion";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

import { getApiUrl, getWsUrl } from "@/lib/config";

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(getApiUrl("/dashboard"), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();

    let ws: WebSocket | null = null;
    const connectWS = () => {
      try {
        ws = new WebSocket(getWsUrl());
        ws.onmessage = () => {
          fetchStats();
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

  // Chart Data Configurations
  const incomeExpenseData = {
    labels: stats?.weekly_labels || ["01", "02", "03", "04", "05", "06", "07"],
    datasets: [
      {
        label: "รายรับ ($)",
        data: stats?.weekly_income || [0, 0, 0, 0, 0, 0, 0],
        borderColor: "#2ECC71",
        backgroundColor: "rgba(46, 204, 113, 0.15)",
        fill: true,
        tension: 0.4,
      },
      {
        label: "รายจ่าย ($)",
        data: stats?.weekly_expense || [0, 0, 0, 0, 0, 0, 0],
        borderColor: "#E74C3C",
        backgroundColor: "rgba(231, 76, 60, 0.15)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const catLabels = stats?.cat_stats?.length ? stats.cat_stats.map((c: any) => c.category) : ["ยังไม่มีสินค้าในคลัง"];
  const catTotals = stats?.cat_stats?.length ? stats.cat_stats.map((c: any) => c.total) : [0];

  const itemCategoryData = {
    labels: catLabels,
    datasets: [
      {
        data: catTotals,
        backgroundColor: ["#C8A24C", "#E3C26E", "#2ECC71", "#E74C3C", "#F39C12", "#3498DB"],
        borderColor: "#141414",
        borderWidth: 2,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: "#ECECEC", font: { family: "Kanit", size: 11 } },
      },
    },
    scales: {
      x: { ticks: { color: "#888888" }, grid: { color: "#2A2A2A" } },
      y: { ticks: { color: "#888888" }, grid: { color: "#2A2A2A" } },
    },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <RefreshCw className="w-8 h-8 text-[#C8A24C] animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-kanit pb-10">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#141414] p-6 rounded-xl border border-[#2A2A2A] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-radial-glow pointer-events-none" />
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40">
              ศูนย์บัญชาการ HUD
            </span>
            <span className="text-xs text-[#888888]">ระบบการจัดการแก๊งโปรโตคอล V4.2</span>
          </div>
          <h1 className="text-2xl font-black tracking-wide text-white">
            ภาพรวมองค์กร <span className="text-[#C8A24C]">BLACK MAMBAS Familie</span>
          </h1>
          <p className="text-xs text-[#888888]">
            ตรวจวัดข้อมูลการเงิน ตู้เซฟ คลังอาวุธยุทธภัณฑ์ และสถิติสมาชิกแก๊งแบบเรียลไทม์
          </p>
        </div>

        <button
          onClick={fetchStats}
          className="flex items-center gap-2 px-4 py-2.5 gold-button-outline rounded-lg text-xs font-bold self-start md:self-auto"
        >
          <RefreshCw className="w-4 h-4" /> อัปเดตข้อมูลล่าสุด
        </button>
      </div>

      {/* Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Current Balance */}
        <motion.div
          whileHover={{ y: -2 }}
          className="glass-card p-5 gold-border-top relative overflow-hidden"
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-[#888888] uppercase tracking-wider">
              ยอดเงินในตู้เซฟปัจจุบัน
            </span>
            <div className="p-2 rounded-lg bg-[#C8A24C]/10 text-[#C8A24C]">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#2ECC71] tracking-tight">
            ${(stats?.current_balance ?? 0).toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-[#2ECC71] mt-2">
            <ArrowUpRight className="w-3.5 h-3.5" /> อัปเดตสดจากระบบการเงินแก๊ง
          </div>
        </motion.div>

        {/* Monthly Income */}
        <motion.div
          whileHover={{ y: -2 }}
          className="glass-card p-5 relative overflow-hidden"
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-[#888888] uppercase tracking-wider">
              รายรับรวมประจำเดือน
            </span>
            <div className="p-2 rounded-lg bg-[#2ECC71]/10 text-[#2ECC71]">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-white tracking-tight">
            ${(stats?.monthly_income ?? 0).toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-[#2ECC71] mt-2">
            <ArrowUpRight className="w-3.5 h-3.5" /> ยอดฝากเงินสะสมเดือนนี้
          </div>
        </motion.div>

        {/* Monthly Expense */}
        <motion.div
          whileHover={{ y: -2 }}
          className="glass-card p-5 relative overflow-hidden"
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-[#888888] uppercase tracking-wider">
              รายจ่ายรวมประจำเดือน
            </span>
            <div className="p-2 rounded-lg bg-[#E74C3C]/10 text-[#E74C3C]">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-white tracking-tight">
            ${(stats?.monthly_expense ?? 0).toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-[#E74C3C] mt-2">
            <ArrowDownRight className="w-3.5 h-3.5" /> ยอดถอนเงินสะสมเดือนนี้
          </div>
        </motion.div>

        {/* Net Profit */}
        <motion.div
          whileHover={{ y: -2 }}
          className="glass-card p-5 relative overflow-hidden"
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-bold text-[#888888] uppercase tracking-wider">
              กำไรสุทธิของแก๊ง
            </span>
            <div className="p-2 rounded-lg bg-[#E3C26E]/10 text-[#E3C26E]">
              <Shield className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#C8A24C] tracking-tight">
            ${(stats?.profit ?? 0).toLocaleString()}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-[#C8A24C] mt-2">
            <CheckCircle2 className="w-3.5 h-3.5" /> ดัชนีความเสถียรทางการเงินจริง
          </div>
        </motion.div>
      </div>

      {/* Secondary Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#141414] p-4 rounded-xl border border-[#2A2A2A]">
          <div className="flex items-center justify-between text-[#888888] text-xs">
            <span>สมาชิกออนไลน์</span>
            <Users className="w-4 h-4 text-[#2ECC71]" />
          </div>
          <p className="text-xl font-bold text-white mt-1">
            {stats?.online_members ?? 0} / {stats?.total_members ?? 0} คน
          </p>
        </div>

        <div className="bg-[#141414] p-4 rounded-xl border border-[#2A2A2A]">
          <div className="flex items-center justify-between text-[#888888] text-xs">
            <span>คลังอาวุธสงคราม</span>
            <Shield className="w-4 h-4 text-[#E74C3C]" />
          </div>
          <p className="text-xl font-bold text-white mt-1">{(stats?.weapons ?? 0).toLocaleString()} ชิ้น</p>
        </div>

        <div className="bg-[#141414] p-4 rounded-xl border border-[#2A2A2A]">
          <div className="flex items-center justify-between text-[#888888] text-xs">
            <span>รายการสินค้าทั้งหมด</span>
            <Package className="w-4 h-4 text-[#E3C26E]" />
          </div>
          <p className="text-xl font-bold text-white mt-1">{(stats?.items ?? 0).toLocaleString()} ชิ้น</p>
        </div>

        <div className="bg-[#141414] p-4 rounded-xl border border-[#2A2A2A]">
          <div className="flex items-center justify-between text-[#888888] text-xs">
            <span>จำนวนสมาชิกในแก๊ง</span>
            <Users className="w-4 h-4 text-[#3498DB]" />
          </div>
          <p className="text-xl font-bold text-white mt-1">{(stats?.total_members ?? 0).toLocaleString()} คน</p>
        </div>
      </div>

      {/* Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income vs Expense Line Chart */}
        <div className="lg:col-span-2 glass-card p-5 border border-[#2A2A2A]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                วิเคราะห์กระแสเงินสดการเงิน
              </h3>
              <p className="text-[11px] text-[#888888]">เปรียบเทียบรายรับและรายจ่ายในรอบ 7 วัน</p>
            </div>
            <span className="hud-pill bg-[#2ECC71]/10 text-[#2ECC71] border border-[#2ECC71]/30">
              ข้อมูลงสด
            </span>
          </div>
          <div className="h-64">
            <Line data={incomeExpenseData} options={chartOptions} />
          </div>
        </div>

        {/* Item Stash Breakdown Doughnut */}
        <div className="glass-card p-5 border border-[#2A2A2A]">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#ECECEC] uppercase tracking-wider">
              สัดส่วนสิ่งของในคลัง
            </h3>
            <p className="text-[11px] text-[#888888]">กระจายสัดส่วนตามหมวดหมู่สิ่งของ</p>
          </div>
          <div className="h-56 flex items-center justify-center">
            <Doughnut data={itemCategoryData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      {/* Lower Row: Recent Transactions & Activity Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="glass-card p-5 border border-[#2A2A2A]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Wallet className="w-4 h-4 text-[#C8A24C]" /> รายการธุรกรรมล่าสุด
            </h3>
            <span className="text-xs text-[#C8A24C] hover:underline cursor-pointer">
              ดูทั้งหมด
            </span>
          </div>
          <div className="divide-y divide-[#2A2A2A]">
            {stats?.recent_trans?.map((tx: any) => (
              <div key={tx.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-white">{tx.category || tx.type}</p>
                  <p className="text-[11px] text-[#888888]">
                    โดย {tx.sender_name} • {new Date(tx.created_at).toLocaleTimeString("th-TH")}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-xs font-bold ${
                      tx.type === "Deposit" ? "text-[#2ECC71]" : "text-[#E74C3C]"
                    }`}
                  >
                    {tx.type === "Deposit" ? "+" : "-"}${tx.amount?.toLocaleString()}
                  </p>
                  <span className="hud-pill bg-[#1D1D1D] text-[#888888] text-[9px]">
                    {tx.status === "Approved" ? "อนุมัติแล้ว" : tx.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity Timeline */}
        <div className="glass-card p-5 border border-[#2A2A2A]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#C8A24C]" /> ความเคลื่อนไหวล่าสุดในองค์กร
            </h3>
            <span className="text-xs text-[#C8A24C] hover:underline cursor-pointer">
              ดูประวัติระบบ
            </span>
          </div>
          <div className="space-y-3">
            {stats?.recent_logs?.map((log: any) => (
              <div
                key={log.id}
                className="p-3 bg-[#090909] rounded-lg border border-[#2A2A2A] flex items-start gap-3"
              >
                <div className="w-2 h-2 rounded-full bg-[#C8A24C] mt-1.5 shrink-0" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-white">{log.title}</p>
                    <span className="text-[9px] text-[#888888]">
                      {new Date(log.created_at).toLocaleTimeString("th-TH")}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#888888]">{log.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
