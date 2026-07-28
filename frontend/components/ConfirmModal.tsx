"use client";

import React from "react";
import { ShieldAlert, Trash2, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = "ยืนยันการทำรายการ",
  description = "คุณแน่ใจหรือไม่ว่าต้องการลบรายการนี้?",
  confirmText = "ยืนยันลบข้อมูล",
  cancelText = "ยกเลิก",
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4 font-kanit">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="w-full max-w-md bg-[#141414] border border-[#E74C3C]/50 rounded-2xl p-6 shadow-[0_0_50px_rgba(231,76,60,0.25)] relative overflow-hidden"
        >
          {/* Glowing Red Top Line */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#E74C3C] to-transparent" />

          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-[#888888] hover:text-white p-1.5 rounded-lg hover:bg-[#1D1D1D] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col items-center text-center space-y-4 pt-2">
            {/* Warning Shield Icon */}
            <div className="w-16 h-16 rounded-2xl bg-[#E74C3C]/10 border border-[#E74C3C]/40 flex items-center justify-center shadow-[0_0_25px_rgba(231,76,60,0.35)] animate-pulse">
              <ShieldAlert className="w-8 h-8 text-[#E74C3C]" />
            </div>

            {/* Title & Description */}
            <div className="space-y-1">
              <h3 className="text-lg font-black text-white tracking-wide uppercase">{title}</h3>
              <p className="text-xs text-[#888888] leading-relaxed px-2">{description}</p>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 w-full pt-4 border-t border-[#2A2A2A]">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 bg-[#090909] hover:bg-[#1D1D1D] border border-[#2A2A2A] rounded-xl text-xs font-bold text-[#888888] hover:text-white transition-colors"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className="flex-1 py-2.5 bg-gradient-to-r from-[#E74C3C] to-[#C0392B] hover:from-[#C0392B] hover:to-[#A93226] text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(231,76,60,0.4)] transition-all transform active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                {confirmText}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
