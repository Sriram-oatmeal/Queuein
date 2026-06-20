import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "../lib/supabase";
import type { Store } from "../lib/types";

export default function QRPosterPage() {
  const { storeId } = useParams();
  const [store, setStore] = useState<Store | null>(null);

  useEffect(() => {
    if (!storeId) return;
    supabase
      .from("stores")
      .select("*")
      .eq("id", storeId)
      .single()
      .then(({ data }) => setStore(data as Store));
  }, [storeId]);

  const joinUrl = `${window.location.origin}/j/${storeId}`;

  if (!store) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <p className="font-body text-ivory/50">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <nav className="flex items-center justify-between px-6 py-6 max-w-2xl mx-auto print:hidden">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="text-ivory/60 hover:text-ivory">
            <ArrowLeft size={20} />
          </Link>
          <span className="font-display text-xl">QR poster</span>
        </div>
        <button
          onClick={() => window.print()}
          className="font-body font-semibold bg-marigold text-ink px-4 py-2 rounded-full flex items-center gap-2 hover:bg-marigolddark transition-colors"
        >
          <Printer size={16} /> Print
        </button>
      </nav>

      <main className="max-w-2xl mx-auto px-6 pb-24 print:max-w-none">
        <div className="bg-ivory text-ink rounded-3xl p-12 text-center print:rounded-none print:p-0">
          <p className="font-body uppercase tracking-widest text-sm text-plum mb-2">
            {store.name}
          </p>
          <h1 className="font-display text-4xl mb-8">Scan to join the queue</h1>
          <div className="bg-white inline-block p-6 rounded-2xl">
            <QRCodeSVG value={joinUrl} size={260} fgColor="#1C1730" />
          </div>
          <p className="font-body text-ink/60 mt-8 max-w-sm mx-auto">
            Open your phone's camera, scan this code, and choose Trial Room or Billing.
            No app needed — keep shopping while you wait.
          </p>
          <p className="font-body text-ink/30 text-xs mt-6 break-all">{joinUrl}</p>
        </div>
      </main>
    </div>
  );
}
