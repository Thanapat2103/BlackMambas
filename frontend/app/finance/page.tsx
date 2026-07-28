"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  FileSpreadsheet,
  FileText
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/Toast";
import { isRoleAllowed } from "@/lib/auth";
import ConfirmModal from "@/components/ConfirmModal";

export default function FinancePage() {
  const { showToast } = useToast();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  // Modal State
  const [modalType, setModalType] = useState<"Deposit" | "Withdraw" | "Transfer" | null>(null);
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("ส่วนแบ่งปล้นใหญ่");
  const [receiver, setReceiver] = useState("");
  const [note, setNote] = useState("");

  const fetchTransactions = async () => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch("http://localhost:8080/api/v1/finance", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setTransactions(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const handleApproveTx = async (id: number) => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(`http://localhost:8080/api/v1/finance/${id}/approve`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        fetchTransactions();
        showToast("success", "อนุมัติรายการสำเร็จ", `อนุมัติคำร้อง #${id} เข้าสู่ตู้เซฟกลางเรียบร้อยแล้ว`);
      } else {
        showToast("danger", "ไม่สามารถอนุมัติได้", data.error || "เกิดข้อผิดพลาดในการอนุมัติ");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  const handleRejectTx = async (id: number) => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(`http://localhost:8080/api/v1/finance/${id}/reject`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        fetchTransactions();
        showToast("warning", "ปฏิเสธรายการแล้ว", `ปฏิเสธคำร้อง #${id} เรียบร้อยแล้ว`);
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", data.error || "ไม่สามารถปฏิเสธรายการได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: number | null }>({
    isOpen: false,
    id: null,
  });

  const handleDeleteTx = (id: number) => {
    setDeleteConfirm({ isOpen: true, id });
  };

  const executeDeleteTx = async () => {
    if (!deleteConfirm.id) return;
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(`http://localhost:8080/api/v1/finance/${deleteConfirm.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        fetchTransactions();
        showToast("success", "ลบประวัติการเงินสำเร็จ", `ลบรายการธุรกรรม #${deleteConfirm.id} ออกจากระบบเรียบร้อยแล้ว`);
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", data.error || "ไม่สามารถลบรายการได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalType || !amount) return;

    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch("http://localhost:8080/api/v1/finance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: modalType,
          amount: parseFloat(amount),
          category,
          receiver,
          note,
          member_id: 1,
        }),
      });
      if (res.ok) {
        setModalType(null);
        setAmount("");
        setNote("");
        fetchTransactions();
        showToast(
          "success",
          "ทำรายการสำเร็จ",
          `บันทึกรายการ ${modalType === "Deposit" ? "ฝากเงิน" : modalType === "Withdraw" ? "ถอนเงิน" : "โอนเงิน"} จำนวน $${parseFloat(amount).toLocaleString()} เรียบร้อยแล้ว`
        );
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถทำรายการทางการเงินได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาดในการเชื่อมต่อ", "โปรดตรวจสอบการเชื่อมต่อเซิร์ฟเวอร์");
    }
  };

  const exportCSV = () => {
    try {
      const headers = ["ID,ประเภท,จำนวนเงิน,หมวดหมู่,ผู้ดำเนินการ,ผู้รับ,สถานะ,วันที่\n"];
      const rows = transactions.map(
        (t) =>
          `${t.id},${t.type},${t.amount},${t.category},${t.sender_name},${t.receiver_name || "-"},${t.status},${t.created_at}`
      );
      const blob = new Blob([headers + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `GANG_LEDGER_FINANCE_${Date.now()}.csv`;
      a.click();
      showToast("success", "ส่งออกสำเร็จ", "ดาวน์โหลดรายงานบัญชีทางการเงิน CSV เรียบร้อยแล้ว");
    } catch (e) {
      showToast("danger", "ส่งออกไม่สำเร็จ", "เกิดข้อผิดพลาดในการสร้างไฟล์รายงาน");
    }
  };

  const filteredTx = transactions.filter((t) => {
    const matchesFilter = filterType === "ALL" || t.type === filterType;
    const matchesSearch =
      t.sender_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.note?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6 font-kanit pb-10">
      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#141414] p-6 rounded-xl border border-[#2A2A2A]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="hud-pill bg-[#2ECC71]/15 text-[#2ECC71] border border-[#2ECC71]/40">
              คลังการเงินแก๊ง
            </span>
            <span className="text-xs text-[#888888]">ระบบบริหารจัดการตู้เซฟ</span>
          </div>
          <h1 className="text-2xl font-black tracking-wide text-white">
            ระบบฝากถอน & <span className="text-[#C8A24C]">ควบคุมคลังเงิน</span>
          </h1>
          <p className="text-xs text-[#888888]">
            ฝากเงิน ถอนเงิน โอนเงินระหว่างสมาชิกแก๊ง พร้อมระบบอนุมัติรายการและส่งออกรายงาน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setModalType("Deposit")}
            className="px-4 py-2.5 gold-button rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> ฝากเงินเข้าคลัง
          </button>
          {isRoleAllowed(["Boss", "Miniboss"]) && (
            <button
              onClick={() => setModalType("Withdraw")}
              className="px-4 py-2.5 bg-[#E74C3C]/20 text-[#E74C3C] border border-[#E74C3C]/40 hover:bg-[#E74C3C]/30 rounded-lg text-xs font-bold flex items-center gap-1.5"
            >
              <ArrowDownRight className="w-4 h-4" /> ถอนเงินจากคลัง
            </button>
          )}
          <button
            onClick={() => setModalType("Transfer")}
            className="px-4 py-2.5 bg-[#1D1D1D] hover:bg-[#2A2A2A] text-white border border-[#2A2A2A] rounded-lg text-xs font-bold flex items-center gap-1.5"
          >
            <ArrowUpRight className="w-4 h-4" /> โอนเงินสมาชิก
          </button>
        </div>
      </div>

      {/* Export & Search Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-[#141414] p-4 rounded-xl border border-[#2A2A2A]">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#888888] absolute left-3 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ค้นหาชื่อสมาชิก / หมายเหตุ..."
              className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg py-2 pl-9 pr-3 text-xs text-white placeholder-[#888888] focus:outline-none"
            />
          </div>

          <div className="flex bg-[#090909] p-1 rounded-lg border border-[#2A2A2A]">
            {[
              { label: "ทั้งหมด", val: "ALL" },
              { label: "ฝากเงิน", val: "Deposit" },
              { label: "ถอนเงิน", val: "Withdraw" },
              { label: "โอนเงิน", val: "Transfer" },
            ].map((f) => (
              <button
                key={f.val}
                onClick={() => setFilterType(f.val)}
                className={`px-3 py-1 text-[10px] font-bold rounded ${
                  filterType === f.val
                    ? "bg-[#C8A24C] text-[#090909]"
                    : "text-[#888888] hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#090909] hover:bg-[#1D1D1D] border border-[#2A2A2A] rounded-lg text-xs text-[#ECECEC]"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#2ECC71]" /> ส่งออก CSV
          </button>
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#090909] hover:bg-[#1D1D1D] border border-[#2A2A2A] rounded-lg text-xs text-[#ECECEC]"
          >
            <FileText className="w-4 h-4 text-[#C8A24C]" /> ส่งออก PDF/Excel
          </button>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="glass-card border border-[#2A2A2A] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-[#ECECEC]">
            <thead className="bg-[#1D1D1D] text-[10px] uppercase tracking-wider text-[#888888] border-b border-[#2A2A2A]">
              <tr>
                <th className="p-4">รหัส</th>
                <th className="p-4">ประเภท</th>
                <th className="p-4">หมวดหมู่</th>
                <th className="p-4">จำนวนเงิน ($)</th>
                <th className="p-4">ผู้ทำรายการ</th>
                <th className="p-4">สถานะ</th>
                <th className="p-4">คงเหลือหลังทำรายการ</th>
                <th className="p-4">วันที่ทำรายการ</th>
                {isRoleAllowed(["Boss", "Miniboss"]) && <th className="p-4 text-right">อนุมัติ / ปฏิเสธ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2A2A]">
              {filteredTx.map((tx) => (
                <tr key={tx.id} className="hover:bg-[#1D1D1D]/40 transition-colors">
                  <td className="p-4 font-mono text-[#888888]">#{tx.id}</td>
                  <td className="p-4">
                    <span
                      className={`hud-pill ${
                        tx.type === "Deposit"
                          ? "bg-[#2ECC71]/15 text-[#2ECC71] border border-[#2ECC71]/40"
                          : tx.type === "Withdraw"
                          ? "bg-[#E74C3C]/15 text-[#E74C3C] border border-[#E74C3C]/40"
                          : "bg-[#3498DB]/15 text-[#3498DB] border border-[#3498DB]/40"
                      }`}
                    >
                      {tx.type === "Deposit" ? "ฝากเงิน" : tx.type === "Withdraw" ? "ถอนเงิน" : "โอนเงิน"}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-white">{tx.category || "ทั่วไป"}</td>
                  <td className="p-4 font-bold text-[#2ECC71]">
                    ${tx.amount?.toLocaleString()}
                  </td>
                  <td className="p-4">{tx.sender_name}</td>
                  <td className="p-4">
                    {tx.status === "Approved" ? (
                      <span className="flex items-center gap-1 text-[#2ECC71] font-bold text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> อนุมัติแล้ว
                      </span>
                    ) : tx.status === "Rejected" ? (
                      <span className="flex items-center gap-1 text-[#E74C3C] font-bold text-[11px]">
                        <XCircle className="w-3.5 h-3.5" /> ปฏิเสธแล้ว
                      </span>
                    ) : (
                      <span className="hud-pill bg-[#F39C12]/15 text-[#F39C12] border border-[#F39C12]/40 text-[10px] animate-pulse">
                        ⏳ รอการอนุมัติ
                      </span>
                    )}
                  </td>
                  <td className="p-4 font-mono text-[#C8A24C] font-bold">
                    {tx.status === "Approved" ? `$${tx.balance_after?.toLocaleString()}` : "-"}
                  </td>
                  <td className="p-4 text-[#888888]">
                    {new Date(tx.created_at).toLocaleString("th-TH")}
                  </td>
                  {isRoleAllowed(["Boss", "Miniboss"]) && (
                    <td className="p-4 text-right space-x-2 flex items-center justify-end">
                      {tx.status === "Pending" ? (
                        <>
                          <button
                            onClick={() => handleApproveTx(tx.id)}
                            className="px-2.5 py-1 bg-[#2ECC71]/15 text-[#2ECC71] border border-[#2ECC71]/40 rounded hover:bg-[#2ECC71]/30 text-[10px] font-bold"
                          >
                            อนุมัติ
                          </button>
                          <button
                            onClick={() => handleRejectTx(tx.id)}
                            className="px-2.5 py-1 bg-[#E74C3C]/15 text-[#E74C3C] border border-[#E74C3C]/40 rounded hover:bg-[#E74C3C]/30 text-[10px] font-bold"
                          >
                            ปฏิเสธ
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] text-[#888888] font-mono mr-2">
                          {tx.status === "Approved" ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว"}
                        </span>
                      )}
                      <button
                        onClick={() => handleDeleteTx(tx.id)}
                        title="ลบรายการนี้ออกจากประวัติ"
                        className="p-1 bg-[#E74C3C]/10 text-[#E74C3C] hover:bg-[#E74C3C]/30 rounded border border-[#E74C3C]/40 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Action Modal */}
      <AnimatePresence>
        {modalType && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#141414] border border-[#C8A24C]/40 rounded-xl p-6 shadow-2xl"
            >
              <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-1 flex items-center gap-2">
                <Wallet className="w-5 h-5 text-[#C8A24C]" /> ทำรายการ {modalType === "Deposit" ? "ฝากเงิน" : modalType === "Withdraw" ? "ถอนเงิน" : "โอนเงิน"}
              </h2>
              <p className="text-xs text-[#888888] mb-4">
                ลงบันทึกการเคลื่อนไหวทางการเงินเข้าสู่สมุดบัญชีแก๊ง
              </p>

              <form onSubmit={handleCreateTransaction} className="space-y-4">
                <div>
                  <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                    จำนวนเงิน ($)
                  </label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="เช่น 50000"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                    หมวดหมู่รายการ
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  >
                    <option value="ส่วนแบ่งปล้นใหญ่">ส่วนแบ่งปล้นใหญ่</option>
                    <option value="ขายอาวุธสงคราม">ขายอาวุธสงคราม</option>
                    <option value="บำรุงรักษาคลังอาวุธ">บำรุงรักษาคลังอาวุธ</option>
                    <option value="เงินเดือนสมาชิก">เงินเดือนสมาชิก</option>
                  </select>
                </div>

                {modalType === "Transfer" && (
                  <div>
                    <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                      สมาชิกผู้รับเงิน
                    </label>
                    <input
                      type="text"
                      value={receiver}
                      onChange={(e) => setReceiver(e.target.value)}
                      placeholder="เช่น Marco Rossi"
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold text-[#888888] uppercase block mb-1">
                    หมายเหตุ / รายละเอียดปฏิบัติการ
                  </label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    rows={2}
                    placeholder="รายละเอียดวัตถุประสงค์การทำรายการ..."
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="flex-1 py-2.5 border border-[#2A2A2A] rounded-lg text-xs font-bold text-[#888888] hover:text-white"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 gold-button rounded-lg text-xs font-bold uppercase"
                  >
                    ยืนยันรายการ
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Confirm Modal for Finance Log Deletion */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: null })}
        onConfirm={executeDeleteTx}
        title="ยืนยันการลบประวัติธุรกรรม"
        description={`คุณแน่ใจหรือไม่ว่าต้องการลบรายการธุรกรรม #${deleteConfirm.id} ออกจากประวัติการเงิน? (จะไม่กระทบยอดเงินในตู้เซฟกลาง)`}
        confirmText="ยืนยันการลบ"
        cancelText="ยกเลิก"
      />
    </div>
  );
}
