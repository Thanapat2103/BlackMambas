"use client";

import React, { createContext, useContext, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type ToastType = "success" | "danger" | "warning" | "info";

interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message: string;
}

interface ToastContextType {
  showToast: (type: ToastType, title: string, message: string) => void;
}

const ToastContext = createContext<ToastContextType>({
  showToast: () => {},
});

export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = (type: ToastType, title: string, message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 font-kanit max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className={`pointer-events-auto p-4 rounded-xl border backdrop-blur-md shadow-2xl flex items-start gap-3 justify-between ${
                toast.type === "success"
                  ? "bg-[#141414]/95 border-[#2ECC71]/40 text-white"
                  : toast.type === "danger"
                  ? "bg-[#141414]/95 border-[#E74C3C]/40 text-white"
                  : toast.type === "warning"
                  ? "bg-[#141414]/95 border-[#F39C12]/40 text-white"
                  : "bg-[#141414]/95 border-[#C8A24C]/40 text-white"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {toast.type === "success" && <CheckCircle2 className="w-5 h-5 text-[#2ECC71] shrink-0 mt-0.5" />}
                {toast.type === "danger" && <XCircle className="w-5 h-5 text-[#E74C3C] shrink-0 mt-0.5" />}
                {toast.type === "warning" && <AlertTriangle className="w-5 h-5 text-[#F39C12] shrink-0 mt-0.5" />}
                {toast.type === "info" && <Info className="w-5 h-5 text-[#C8A24C] shrink-0 mt-0.5" />}
                <div>
                  <h4 className="text-xs font-bold">{toast.title}</h4>
                  <p className="text-[11px] text-[#888888] mt-0.5">{toast.message}</p>
                </div>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-[#888888] hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
