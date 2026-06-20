import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { QueueType, Store } from "../lib/types";

export default function StoreSetupPage() {
  const { storeId } = useParams();
  const [store, setStore] = useState<Store | null>(null);
  const [queueTypes, setQueueTypes] = useState<QueueType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  async function load() {
    if (!storeId) return;
    setLoading(true);
    const [{ data: storeData }, { data: qtData }] = await Promise.all([
      supabase.from("stores").select("*").eq("id", storeId).single(),
      supabase.from("queue_types").select("*").eq("store_id", storeId).order("type"),
    ]);
    if (storeData) setStore(storeData as Store);
    if (qtData) setQueueTypes(qtData as QueueType[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  async function saveStore() {
    if (!store) return;
    setSaving(true);
    await supabase
      .from("stores")
      .update({ name: store.name, address: store.address })
      .eq("id", store.id);
    setSaving(false);
    setSavedMessage("Saved");
    setTimeout(() => setSavedMessage(null), 2000);
  }

  async function saveQueueType(qt: QueueType) {
    setSaving(true);
    await supabase
      .from("queue_types")
      .update({
        num_stations: qt.num_stations,
        active_stations: Math.min(qt.active_stations, qt.num_stations),
        avg_service_minutes: qt.avg_service_minutes,
      })
      .eq("id", qt.id);
    setSaving(false);
    setSavedMessage("Saved");
    setTimeout(() => setSavedMessage(null), 2000);
  }

  function updateQueueTypeField(id: string, field: keyof QueueType, value: number) {
    setQueueTypes((prev) =>
      prev.map((qt) => (qt.id === id ? { ...qt, [field]: value } : qt))
    );
  }

  if (loading || !store) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <p className="font-body text-ivory/50">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <nav className="flex items-center gap-4 px-6 py-6 max-w-3xl mx-auto">
        <Link to="/dashboard" className="text-ivory/60 hover:text-ivory">
          <ArrowLeft size={20} />
        </Link>
        <span className="font-display text-xl">Store settings</span>
      </nav>

      <main className="max-w-3xl mx-auto px-6 pb-24 space-y-6">
        <div className="bg-plum/60 rounded-2xl p-6">
          <h2 className="font-display text-xl mb-4">Store details</h2>
          <div className="space-y-3">
            <div>
              <label className="font-body text-xs text-ivory/60 mb-1 block">Store name</label>
              <input
                value={store.name}
                onChange={(e) => setStore({ ...store, name: e.target.value })}
                className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
              />
            </div>
            <div>
              <label className="font-body text-xs text-ivory/60 mb-1 block">Address</label>
              <input
                value={store.address ?? ""}
                onChange={(e) => setStore({ ...store, address: e.target.value })}
                className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
              />
            </div>
            <button
              onClick={saveStore}
              disabled={saving}
              className="font-body font-semibold bg-marigold text-ink px-5 py-2.5 rounded-lg hover:bg-marigolddark transition-colors disabled:opacity-50"
            >
              Save store details
            </button>
          </div>
        </div>

        {queueTypes.map((qt) => (
          <div key={qt.id} className="bg-plum/60 rounded-2xl p-6">
            <h2 className="font-display text-xl mb-1">{qt.label}</h2>
            <p className="font-body text-ivory/50 text-sm mb-4">
              {qt.type === "trial_room"
                ? "Customers see room availability rather than an exact ETA, since try-on time varies a lot."
                : "Customers see their position and an estimated wait time."}
            </p>
            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="font-body text-xs text-ivory/60 mb-1 block">
                  Number of {qt.type === "trial_room" ? "rooms" : "counters"}
                </label>
                <input
                  type="number"
                  min={1}
                  value={qt.num_stations}
                  onChange={(e) =>
                    updateQueueTypeField(qt.id, "num_stations", Number(e.target.value))
                  }
                  className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
                />
              </div>
              <div>
                <label className="font-body text-xs text-ivory/60 mb-1 block">
                  Average service time (minutes)
                </label>
                <input
                  type="number"
                  min={1}
                  value={qt.avg_service_minutes}
                  onChange={(e) =>
                    updateQueueTypeField(qt.id, "avg_service_minutes", Number(e.target.value))
                  }
                  className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
                />
              </div>
            </div>
            <button
              onClick={() => saveQueueType(qt)}
              disabled={saving}
              className="font-body font-semibold bg-marigold text-ink px-5 py-2.5 rounded-lg hover:bg-marigolddark transition-colors disabled:opacity-50"
            >
              Save {qt.label.toLowerCase()} settings
            </button>
          </div>
        ))}

        {savedMessage && (
          <p className="fixed bottom-6 right-6 bg-sage text-ink font-body font-semibold px-4 py-2 rounded-full">
            {savedMessage}
          </p>
        )}
      </main>
    </div>
  );
}
