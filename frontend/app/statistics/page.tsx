"use client";

import React from "react";
import { BarChart3, PieChart, TrendingUp, ShieldAlert, Activity } from "lucide-react";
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
import { Line, Bar, Pie, Radar } from "react-chartjs-2";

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

import { getApiUrl } from "@/lib/config";

export default function StatisticsPage() {
  const [stats, setStats] = React.useState<any>(null);

  React.useEffect(() => {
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
      }
    };
    fetchStats();
  }, []);

  const lineChartData = {
    labels: stats?.weekly_labels || ["01", "02", "03", "04", "05", "06", "07"],
    datasets: [
      {
        label: "รายรับสะสม ($)",
        data: stats?.weekly_income || [0, 0, 0, 0, 0, 0, 0],
        borderColor: "#C8A24C",
        backgroundColor: "rgba(200, 162, 76, 0.2)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const barChartData = {
    labels: ["ยอดเงินคงเหลือ", "รายรับสะสมเดือนนี้", "รายจ่ายสะสมเดือนนี้", "กำไรสุทธิ"],
    datasets: [
      {
        label: "จำนวนเงิน ($)",
        data: [
          stats?.current_balance ?? 0,
          stats?.monthly_income ?? 0,
          stats?.monthly_expense ?? 0,
          stats?.profit ?? 0,
        ],
        backgroundColor: ["#C8A24C", "#2ECC71", "#E74C3C", "#3498DB"],
        borderRadius: 8,
      },
    ],
  };

  const catLabels = stats?.cat_stats?.length ? stats.cat_stats.map((c: any) => c.category) : ["ไม่มีข้อมูล"];
  const catTotals = stats?.cat_stats?.length ? stats.cat_stats.map((c: any) => c.total) : [0];

  const pieChartData = {
    labels: catLabels,
    datasets: [
      {
        data: catTotals,
        backgroundColor: [
          "#C8A24C",
          "#E3C26E",
          "#3498DB",
          "#9B59B6",
          "#1ABC9C",
          "#F39C12",
          "#2ECC71",
        ],
      },
    ],
  };

  return (
    <div className="space-y-6 font-kanit pb-10">
      <div className="bg-[#141414] p-6 rounded-xl border border-[#2A2A2A]">
        <div className="flex items-center gap-2 mb-1">
          <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40">
            ระบบวิเคราะห์สถิติขั้นสูง
          </span>
          <span className="text-xs text-[#888888]">วิเคราะห์ข้อมูลเชิงลึก</span>
        </div>
        <h1 className="text-2xl font-black tracking-wide text-white">
          สถิติองค์กร <span className="text-[#C8A24C]">และกราฟความหนาแน่น</span>
        </h1>
        <p className="text-xs text-[#888888]">
          กราฟประมาณการรายได้ กราฟแท่งจำแนกประเภทรายรับรายจ่าย กราฟวงกลมสัดส่วนยศ และความเคลื่อนไหว 28 วัน
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line Chart */}
        <div className="glass-card p-5 border border-[#2A2A2A]">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#C8A24C]" /> แนวโน้มการเติบโตของเงินคลัง
          </h3>
          <div className="h-64">
            <Line data={lineChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Bar Chart */}
        <div className="glass-card p-5 border border-[#2A2A2A]">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#C8A24C]" /> สัดส่วนปริมาณหมุนเวียนทางการเงิน
          </h3>
          <div className="h-64">
            <Bar data={barChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pie Chart */}
        <div className="glass-card p-5 border border-[#2A2A2A]">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <PieChart className="w-4 h-4 text-[#C8A24C]" /> สัดส่วนลำดับชั้นยศสมาชิก
          </h3>
          <div className="h-56 flex items-center justify-center">
            <Pie data={pieChartData} options={{ responsive: true, maintainAspectRatio: false }} />
          </div>
        </div>

        {/* Tactical Heatmap Representation */}
        <div className="lg:col-span-2 glass-card p-5 border border-[#2A2A2A]">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#C8A24C]" /> กราฟความหนาแน่นกิจกรรมประจำวัน (28 วัน)
          </h3>
          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 28 }).map((_, i) => {
              const intensity = (i * 37) % 100;
              return (
                <div
                  key={i}
                  className="h-12 rounded-lg border border-[#2A2A2A] p-2 flex flex-col justify-between text-[9px] font-mono"
                  style={{
                    backgroundColor: `rgba(200, 162, 76, ${Math.max(intensity / 100, 0.1)})`,
                  }}
                >
                  <span className="text-[#ECECEC] font-bold">วันที่ {i + 1}</span>
                  <span className="text-[#090909] font-black">{intensity}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
