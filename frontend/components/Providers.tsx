"use client";

import React, { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "./Toast";

export default function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 5,
            refetchOnWindowFocus: true,
          },
        },
      })
  );

  useEffect(() => {
    let ws: WebSocket | null = null;
    const connectWS = () => {
      try {
        ws = new WebSocket("ws://localhost:8080/ws");
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.event) {
              queryClient.invalidateQueries();
            }
          } catch (e) {
            console.error(e);
          }
        };
        ws.onclose = () => {
          setTimeout(connectWS, 3000);
        };
      } catch (err) {
        console.error("WS error", err);
      }
    };
    connectWS();
    return () => {
      if (ws) ws.close();
    };
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        {children}
      </ToastProvider>
    </QueryClientProvider>
  );
}
