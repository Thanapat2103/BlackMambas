"use client";

import React, { useState, useEffect } from "react";
import { Search, X, Users, Wallet, Package, ShieldAlert } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getApiUrl } from "@/lib/config";

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{
    members: Array<{ id: number; character_name: string; citizen_id: string }>;
    inventory: Array<{ id: number; name: string; category: string; quantity: number }>;
    finance: Array<{ id: number; type: string; amount: number; sender_name: string }>;
  } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        isOpen ? onClose() : null;
      }
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    const timer = setTimeout(() => {
      fetch(getApiUrl(`/search?q=${encodeURIComponent(query)}`), {
        headers: { Authorization: `Bearer ${localStorage.getItem("gang_token") || ""}` },
      })
        .then((res) => res.json())
        .then((data) => setResults(data))
        .catch(() => setResults(null));
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-start justify-center pt-20 p-4 font-kanit">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: -20 }}
          className="w-full max-w-2xl bg-[#141414] border border-[#C8A24C]/40 rounded-xl shadow-gold-glow overflow-hidden"
        >
          {/* Search Header Input */}
          <div className="p-4 bg-[#1D1D1D] border-b border-[#2A2A2A] flex items-center gap-3">
            <Search className="w-5 h-5 text-[#C8A24C]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาชื่อสมาชิก, รายการเงิน, คลังอาวุธ..."
              className="w-full bg-transparent text-white text-sm focus:outline-none placeholder-[#888888]"
            />
            <button onClick={onClose} className="p-1 hover:bg-[#2A2A2A] rounded">
              <X className="w-5 h-5 text-[#888888]" />
            </button>
          </div>

          {/* Results Area */}
          <div className="p-4 max-h-[60vh] overflow-y-auto divide-y divide-[#2A2A2A]">
            {!query && (
              <div className="py-8 text-center text-[#888888]">
                <ShieldAlert className="w-8 h-8 text-[#C8A24C] mx-auto mb-2 opacity-50" />
                <p className="text-xs">พิมพ์คำค้นหาเพื่อดึงข้อมูลจากฐานข้อมูลแก๊งแบบเรียลไทม์</p>
              </div>
            )}

            {results && (
              <div className="space-y-4">
                {/* Members */}
                {results.members?.length > 0 && (
                  <div>
                    <h4 className="text-[10px] uppercase font-bold text-[#C8A24C] tracking-wider mb-2 flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" /> รายชื่อสมาชิก ({results.members.length})
                    </h4>
                    <div className="space-y-1">
                      {results.members.map((m) => (
                        <div key={m.id} className="p-2 bg-[#090909] hover:bg-[#1D1D1D] rounded border border-[#2A2A2A] flex justify-between items-center text-xs">
                          <span className="font-semibold text-white">{m.character_name}</span>
                          <span className="text-[#888888] font-mono text-[10px]">{m.citizen_id}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inventory */}
                {results.inventory?.length > 0 && (
                  <div>
                    <h4 className="text-[10px] uppercase font-bold text-[#C8A24C] tracking-wider mb-2 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5" /> คลังอาวุธ & สินค้า ({results.inventory.length})
                    </h4>
                    <div className="space-y-1">
                      {results.inventory.map((i) => (
                        <div key={i.id} className="p-2 bg-[#090909] hover:bg-[#1D1D1D] rounded border border-[#2A2A2A] flex justify-between items-center text-xs">
                          <span className="font-semibold text-white">{i.name}</span>
                          <span className="text-[#C8A24C] font-mono text-[10px]">จำนวน: {i.quantity} ({i.category})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Finance */}
                {results.finance?.length > 0 && (
                  <div>
                    <h4 className="text-[10px] uppercase font-bold text-[#C8A24C] tracking-wider mb-2 flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5" /> บันทึกทางการเงิน ({results.finance.length})
                    </h4>
                    <div className="space-y-1">
                      {results.finance.map((f) => (
                        <div key={f.id} className="p-2 bg-[#090909] hover:bg-[#1D1D1D] rounded border border-[#2A2A2A] flex justify-between items-center text-xs">
                          <span className="font-semibold text-white">{f.type} โดย {f.sender_name}</span>
                          <span className="text-[#2ECC71] font-bold">${f.amount?.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
