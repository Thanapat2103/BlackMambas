"use client";

import React, { useEffect, useState } from "react";
import {
  Package,
  Plus,
  Search,
  ArrowRightLeft,
  Trash2,
  Edit,
  Weight,
  XCircle,
  CheckCircle2,
  Building2,
  User
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/Toast";
import { isRoleAllowed } from "@/lib/auth";
import ConfirmModal from "@/components/ConfirmModal";

const categories = [
  { label: "ทั้งหมด", val: "ALL" },
  { label: "อาวุธปืน", val: "Weapons" },
  { label: "กระสุน", val: "Ammo" },
  { label: "อุปกรณ์แพทย์", val: "Medical" },
  { label: "อาหาร", val: "Food" },
  { label: "เครื่องดื่ม", val: "Drink" },
  { label: "ของผิดกฎหมาย", val: "Illegal" },
  { label: "วัตถุดิบ", val: "Material" },
  { label: "เงินคลัง", val: "Money" },
  { label: "หลักฐาน", val: "Evidence" },
  { label: "อื่นๆ", val: "Misc" },
];

const warehousesList = [
  "ตู้เซฟกลางแก๊ง",
  "คลังยุทธภัณฑ์ #1",
  "คลังยุทธภัณฑ์ #2",
  "คลังกระสุนกลาง",
  "รถตู้ขนส่งยุทธการ",
  "เบิกจ่ายส่วนตัวสมาชิก"
];

export default function InventoryPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Add Item Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Weapons");
  const [newItemQuantity, setNewItemQuantity] = useState(1);
  const [newItemWeight, setNewItemWeight] = useState(2.5);
  const [newItemPrice, setNewItemPrice] = useState(15000);
  const [newItemImage, setNewItemImage] = useState("");

  // Transfer / Move Modal state (Icon 1: ArrowRightLeft)
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferItem, setTransferItem] = useState<any>(null);
  const [targetOwner, setTargetOwner] = useState("");
  const [targetQuantity, setTargetQuantity] = useState(1);

  // Edit Details Modal state (Icon 2: Edit)
  const [showEditModal, setShowEditModal] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("Weapons");
  const [editQuantity, setEditQuantity] = useState(1);
  const [editWeight, setEditWeight] = useState(1.0);
  const [editPrice, setEditPrice] = useState(0);
  const [editOwner, setEditOwner] = useState("");
  const [editImage, setEditImage] = useState("");

  const fetchItems = async () => {
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch("http://localhost:8080/api/v1/inventory", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setItems(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  // 1. Add New Item
  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch("http://localhost:8080/api/v1/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newItemName,
          category: newItemCategory,
          quantity: Number(newItemQuantity),
          weight: Number(newItemWeight),
          price: Number(newItemPrice),
          image: newItemImage || "https://images.unsplash.com/photo-1595590424283-b8f17842773f?w=300&h=200&fit=crop",
          owner: "ตู้เซฟกลางแก๊ง",
        }),
      });

      if (res.ok) {
        showToast("success", "เพิ่มสิ่งของสำเร็จ", `นำ ${newItemName} เข้าคลังกลางเรียบร้อยแล้ว`);
        setShowAddModal(false);
        setNewItemName("");
        setNewItemQuantity(1);
        fetchItems();
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถบันทึกข้อมูลสิ่งของได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  // 2. Open Transfer Modal (ArrowRightLeft Icon)
  const openTransferModal = (item: any) => {
    setTransferItem(item);
    setTargetOwner(item.owner || "ตู้เซฟกลางแก๊ง");
    setTargetQuantity(item.quantity || 1);
    setShowTransferModal(true);
  };

  // Submit Transfer (ArrowRightLeft Action)
  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferItem) return;
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(`http://localhost:8080/api/v1/inventory/${transferItem.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          owner: targetOwner,
          quantity: Number(targetQuantity),
        }),
      });

      if (res.ok) {
        showToast("success", "โยกย้ายสำเร็จ", `ปรับปรุงสถานที่จัดเก็บเป็น "${targetOwner}" เรียบร้อยแล้ว`);
        setShowTransferModal(false);
        setTransferItem(null);
        fetchItems();
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถโยกย้ายสิ่งของได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  // 3. Open Edit Modal (Edit Icon)
  const openEditModal = (item: any) => {
    setEditItem(item);
    setEditName(item.name || "");
    setEditCategory(item.category || "Weapons");
    setEditQuantity(item.quantity || 1);
    setEditWeight(item.weight || 1.0);
    setEditPrice(item.price || 0);
    setEditOwner(item.owner || "ตู้เซฟกลางแก๊ง");
    setEditImage(item.image || "");
    setShowEditModal(true);
  };

  // Submit Edit (Edit Action)
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(`http://localhost:8080/api/v1/inventory/${editItem.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editName,
          category: editCategory,
          quantity: Number(editQuantity),
          weight: Number(editWeight),
          price: Number(editPrice),
          owner: editOwner,
          image: editImage,
        }),
      });

      if (res.ok) {
        showToast("success", "แก้ไขข้อมูลสำเร็จ", `อัปเดตข้อมูล ${editName} เรียบร้อยแล้ว`);
        setShowEditModal(false);
        setEditItem(null);
        fetchItems();
      } else {
        showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถแก้ไขข้อมูลได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  // Delete Confirm Modal State
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: number | null; name: string }>({
    isOpen: false,
    id: null,
    name: "",
  });

  // 4. Delete Item
  const handleDeleteItem = (id: number, itemName: string) => {
    setDeleteConfirm({ isOpen: true, id, name: itemName });
  };

  const executeDeleteItem = async () => {
    if (!deleteConfirm.id) return;
    try {
      const token = localStorage.getItem("gang_token") || "";
      const res = await fetch(`http://localhost:8080/api/v1/inventory/${deleteConfirm.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        showToast("success", "ลบสิ่งของสำเร็จ", `นำ ${deleteConfirm.name} ออกจากคลังกลางเรียบร้อย`);
        fetchItems();
      } else {
        showToast("danger", "ลบไม่สำเร็จ", "ไม่สามารถลบสิ่งของได้");
      }
    } catch (err) {
      showToast("danger", "เกิดข้อผิดพลาด", "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
    }
  };

  // Filtering
  const filteredItems = items.filter((item) => {
    const matchCat = selectedCategory === "ALL" || item.category === selectedCategory;
    const matchSearch =
      item.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.owner?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const totalItemsCount = filteredItems.reduce((acc, curr) => acc + (curr.quantity || 0), 0);
  const totalWeightSum = filteredItems.reduce(
    (acc, curr) => acc + (curr.quantity || 0) * (curr.weight || 0),
    0
  );
  const totalEstValue = filteredItems.reduce(
    (acc, curr) => acc + (curr.quantity || 0) * (curr.price || 0),
    0
  );

  return (
    <div className="space-y-6 font-kanit pb-10">
      {/* Header Banner */}
      <div className="bg-[#141414] p-6 rounded-xl border border-[#2A2A2A] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40">
              คลังคลังยุทธภัณฑ์ & ของกลาง
            </span>
            <span className="text-xs text-[#888888]">GANG SAFE VAULT</span>
          </div>
          <h1 className="text-2xl font-black tracking-wide text-white">
            ระบบคลังสินค้า <span className="text-[#C8A24C]">และคลังยุทธการ</span>
          </h1>
          <p className="text-xs text-[#888888]">
            ตรวจนับจำนวนอาวุธปืน เสื้อเกราะ ของผิดกฎหมาย และสิ่งของตู้เซฟกลาง
          </p>
        </div>

        {isRoleAllowed(["Boss", "Miniboss", "Leader"]) && (
          <button
            onClick={() => setShowAddModal(true)}
            className="hud-button flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" /> เพิ่มยุทธภัณฑ์เข้าคลัง
          </button>
        )}
      </div>

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 border border-[#2A2A2A] flex items-center gap-3">
          <div className="p-3 bg-[#C8A24C]/10 rounded-lg text-[#C8A24C] border border-[#C8A24C]/30">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-[#888888] uppercase font-bold">จำนวนสิ่งของทั้งหมด</p>
            <h3 className="text-lg font-black text-white">{totalItemsCount.toLocaleString()} ชิ้น</h3>
          </div>
        </div>

        <div className="glass-card p-4 border border-[#2A2A2A] flex items-center gap-3">
          <div className="p-3 bg-[#C8A24C]/10 rounded-lg text-[#C8A24C] border border-[#C8A24C]/30">
            <Weight className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-[#888888] uppercase font-bold">น้ำหนักรวมตู้เซฟ</p>
            <h3 className="text-lg font-black text-white">{totalWeightSum.toFixed(1)} / 2,500.0 KG</h3>
          </div>
        </div>

        <div className="glass-card p-4 border border-[#2A2A2A] flex items-center gap-3">
          <div className="p-3 bg-[#2ECC71]/10 rounded-lg text-[#2ECC71] border border-[#2ECC71]/30">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] text-[#888888] uppercase font-bold">ประเมินมูลค่าของกลาง</p>
            <h3 className="text-lg font-black text-[#2ECC71]">${totalEstValue.toLocaleString()}</h3>
          </div>
        </div>
      </div>

      {/* Controls & Categories Filter */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
          {categories.map((cat) => (
            <button
              key={cat.val}
              onClick={() => setSelectedCategory(cat.val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border ${
                selectedCategory === cat.val
                  ? "bg-[#C8A24C] text-[#090909] border-[#C8A24C] font-bold"
                  : "bg-[#141414] text-[#888888] border-[#2A2A2A] hover:bg-[#1D1D1D] hover:text-white"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-4 h-4 text-[#888888] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="ค้นหาสิ่งของ..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#141414] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none"
          />
        </div>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredItems.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            className="glass-card p-4 border border-[#2A2A2A] hover:border-[#C8A24C]/60 transition-all group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="hud-pill bg-[#C8A24C]/15 text-[#C8A24C] border border-[#C8A24C]/40 text-[9px]">
                  {item.category}
                </span>
                <span className="text-xs font-black text-white font-mono bg-[#090909] px-2 py-0.5 rounded border border-[#2A2A2A]">
                  x{item.quantity}
                </span>
              </div>

              <div className="w-full h-32 bg-[#090909] rounded-lg border border-[#2A2A2A] overflow-hidden mb-3 p-2 flex items-center justify-center relative">
                <img
                  src={item.image || "https://images.unsplash.com/photo-1595590424283-b8f17842773f?w=300&h=200&fit=crop"}
                  alt={item.name}
                  className="max-h-full object-contain group-hover:scale-105 transition-transform duration-300"
                />
              </div>

              <h3 className="text-sm font-bold text-white mb-1">{item.name}</h3>
              <p className="text-[10px] text-[#888888] mb-2 truncate">
                ผู้ครอบครอง: <span className="text-white">{item.owner || "ตู้เซฟกลางแก๊ง"}</span>
              </p>
            </div>

            <div className="pt-3 border-t border-[#2A2A2A] flex items-center justify-between text-xs">
              <span className="text-[#888888] text-[10px] font-mono">
                {item.weight} KG / ชิ้น
              </span>
              <div className="flex items-center gap-1.5">
                {isRoleAllowed(["Boss", "Miniboss", "Leader"]) && (
                  <>
                    {/* ICON 2: แก้ไขรายละเอียดสิ่งของ (Edit) */}
                    <button
                      onClick={() => openEditModal(item)}
                      title="แก้ไขรายละเอียดสิ่งของ"
                      className="p-1.5 bg-[#090909] hover:bg-[#1D1D1D] text-[#C8A24C] rounded border border-[#2A2A2A] transition-colors"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>

                    {/* ลบสิ่งของ */}
                    <button
                      onClick={() => handleDeleteItem(item.id, item.name)}
                      title="ลบสิ่งของชิ้นนี้ออกจากคลัง"
                      className="p-1.5 bg-[#E74C3C]/10 text-[#E74C3C] hover:bg-[#E74C3C]/30 rounded border border-[#E74C3C]/40 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* 1. Add Item Modal */}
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
                <Package className="w-5 h-5 text-[#C8A24C]" /> เพิ่มสิ่งของเข้าคลังแก๊ง
              </h2>
              <p className="text-xs text-[#888888] mb-4">
                ลงทะเบียนอาวุธปืน เสื้อเกราะ หรือของยุทธการเข้าตู้เซฟ
              </p>

              <form onSubmit={handleAddItem} className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    ชื่อสิ่งของ / อาวุธ
                  </label>
                  <input
                    type="text"
                    required
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="เช่น AP Pistol Heavy"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      หมวดหมู่
                    </label>
                    <select
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                    >
                      {categories.filter((c) => c.val !== "ALL").map((cat) => (
                        <option key={cat.val} value={cat.val}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      จำนวน
                    </label>
                    <input
                      type="number"
                      required
                      value={newItemQuantity}
                      onChange={(e) => setNewItemQuantity(Number(e.target.value))}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      น้ำหนัก (KG)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={newItemWeight}
                      onChange={(e) => setNewItemWeight(Number(e.target.value))}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      ประเมินมูลค่า ($)
                    </label>
                    <input
                      type="number"
                      required
                      value={newItemPrice}
                      onChange={(e) => setNewItemPrice(Number(e.target.value))}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    ลิงก์รูปภาพ (Image URL)
                  </label>
                  <input
                    type="text"
                    value={newItemImage}
                    onChange={(e) => setNewItemImage(e.target.value)}
                    placeholder="https://example.com/weapon.jpg"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-[#090909] border border-[#2A2A2A] rounded-lg text-xs font-bold text-[#888888] hover:text-white"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="hud-button px-5 py-2 text-xs font-bold uppercase tracking-wider"
                  >
                    บันทึกเข้าคลัง
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. Transfer / Move Modal (Connected to ICON 1: ArrowRightLeft) */}
      <AnimatePresence>
        {showTransferModal && transferItem && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#141414] border border-[#C8A24C]/40 rounded-xl p-6 shadow-2xl font-kanit"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <ArrowRightLeft className="w-5 h-5 text-[#C8A24C]" /> โยกย้ายสถานที่จัดเก็บยุทธภัณฑ์
                </h2>
                <button
                  onClick={() => setShowTransferModal(false)}
                  className="text-[#888888] hover:text-white"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#888888] mb-4">
                เปลี่ยนสถานที่ครอบครองหรือย้าย <span className="text-[#C8A24C] font-bold">{transferItem.name}</span> ไปยังตู้เซฟหรือสมาชิกอื่น
              </p>

              <form onSubmit={handleTransferSubmit} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    สถานที่ / ผู้ครอบครองใหม่ (Location / Owner)
                  </label>
                  <input
                    type="text"
                    required
                    value={targetOwner}
                    onChange={(e) => setTargetOwner(e.target.value)}
                    placeholder="เช่น คลังยุทธภัณฑ์ #2 หรือ Vito Corleone"
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none mb-2"
                  />
                  <div className="flex flex-wrap gap-1">
                    {warehousesList.map((wh) => (
                      <button
                        type="button"
                        key={wh}
                        onClick={() => setTargetOwner(wh)}
                        className="text-[9px] px-2 py-0.5 bg-[#090909] hover:bg-[#1D1D1D] text-[#C8A24C] border border-[#2A2A2A] rounded"
                      >
                        + {wh}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    จำนวนที่ต้องการโยกย้าย (Quantity)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={targetQuantity}
                    onChange={(e) => setTargetQuantity(Number(e.target.value))}
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none font-mono"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowTransferModal(false)}
                    className="px-4 py-2 bg-[#090909] border border-[#2A2A2A] rounded-lg text-xs font-bold text-[#888888] hover:text-white"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="hud-button px-5 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" /> ยืนยันการโยกย้าย
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Edit Item Modal (Connected to ICON 2: Edit) */}
      <AnimatePresence>
        {showEditModal && editItem && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-[#141414] border border-[#C8A24C]/40 rounded-xl p-6 shadow-2xl font-kanit"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Edit className="w-5 h-5 text-[#C8A24C]" /> แก้ไขข้อมูลสิ่งของในคลัง
                </h2>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-[#888888] hover:text-white"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#888888] mb-4">
                ปรับปรุงรายละเอียดสิ่งของ <span className="text-[#C8A24C] font-bold">{editItem.name}</span>
              </p>

              <form onSubmit={handleEditSubmit} className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    ชื่อสิ่งของ / อาวุธ
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      หมวดหมู่
                    </label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                    >
                      {categories.filter((c) => c.val !== "ALL").map((cat) => (
                        <option key={cat.val} value={cat.val}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      จำนวนคงเหลือ
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={editQuantity}
                      onChange={(e) => setEditQuantity(Number(e.target.value))}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      น้ำหนัก (KG)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={editWeight}
                      onChange={(e) => setEditWeight(Number(e.target.value))}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                      ประเมินมูลค่า ($)
                    </label>
                    <input
                      type="number"
                      required
                      value={editPrice}
                      onChange={(e) => setEditPrice(Number(e.target.value))}
                      className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    สถานที่จัดเก็บ / ผู้ครอบครอง
                  </label>
                  <input
                    type="text"
                    value={editOwner}
                    onChange={(e) => setEditOwner(e.target.value)}
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-[#888888] uppercase block mb-1">
                    ลิงก์รูปภาพ (Image URL)
                  </label>
                  <input
                    type="text"
                    value={editImage}
                    onChange={(e) => setEditImage(e.target.value)}
                    className="w-full bg-[#090909] border border-[#2A2A2A] focus:border-[#C8A24C] rounded-lg p-2.5 text-xs text-white focus:outline-none font-mono"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 bg-[#090909] border border-[#2A2A2A] rounded-lg text-xs font-bold text-[#888888] hover:text-white"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="hud-button px-5 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> บันทึกการแก้ไข
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Confirm Modal for Inventory Deletion */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, id: null, name: "" })}
        onConfirm={executeDeleteItem}
        title="ยืนยันการลบสิ่งของออกจากคลัง"
        description={`คุณแน่ใจหรือไม่ว่าต้องการลบสิ่งของ "${deleteConfirm.name}" ออกจากคลังกลางแก๊งอย่างถาวร?`}
        confirmText="ยืนยันการลบ"
        cancelText="ยกเลิก"
      />
    </div>
  );
}
