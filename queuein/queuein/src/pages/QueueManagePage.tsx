import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Minus, Plus, PhoneCall, Check, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { QueueEntry, QueueType, Store } from "../lib/types";
import {
  waitingEntries,
  servingCount,
  stationsFree,
  estimatedWaitMinutes,
} from "../lib/queue";

const NO_SHOW_TIMEOUT_MINUTES = 5;

function timeAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes === 1) return "1 min ago";
  return `${minutes} min ago`;
}

export default function QueueManagePage() {
  const { storeId } = useParams();
  const [store, setStore] = useState<Store | null>(null);
  const [queueTypes, setQueueTypes] = useState<QueueType[]>([]);
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!storeId) return;
    const [{ data: storeData }, { data: qtData }] = await Promise.all([
      supabase.from("stores").select("*").eq("id", storeId).single(),
      supabase.from("queue_types").select("*").eq("store_id", storeId).order("type"),
    ]);
    setStore(storeData as Store);
    const qts = (qtData as QueueType[]) ?? [];
    setQueueTypes(qts);

    if (qts.length > 0) {
      const { data: entryData } = await supabase
        .from("queue_entries")
        .select("*")
        .in(
          "queue_type_id",
          qts.map((q) => q.id)
        )
        .order("joined_at", { ascending: true });
      setEntries((entryData as QueueEntry[]) ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storeId]);

  // Realtime sync: re-fetch entries whenever anything changes on this table.
  useEffect(() => {
    if (queueTypes.length === 0) return;
    const channel = supabase
      .channel(`manage-${storeId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queue_entries" },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueTypes.length, storeId]);

  // Auto no-show after timeout.
  useEffect(() => {
    const interval = setInterval(() => {
      const cutoff = Date.now() - NO_SHOW_TIMEOUT_MINUTES * 60000;
      entries
        .filter((e) => e.status === "called" && e.called_at && new Date(e.called_at).getTime() < cutoff)
        .forEach((e) => {
          supabase.from("queue_entries").update({ status: "no_show" }).eq("id", e.id).then();
        });
    }, 30000);
    return () => clearInterval(interval);
  }, [entries]);

  async function callNext(qt: QueueType) {
    const next = waitingEntries(entries.filter((e) => e.queue_type_id === qt.id))[0];
    if (!next) return;
    await supabase
      .from("queue_entries")
      .update({ status: "called", called_at: new Date().toISOString() })
      .eq("id", next.id);
  }

  async function markServed(entry: QueueEntry) {
    await supabase
      .from("queue_entries")
      .update({ status: "done", served_at: new Date().toISOString() })
      .eq("id", entry.id);
  }

  async function markNoShow(entry: QueueEntry) {
    await supabase.from("queue_entries").update({ status: "no_show" }).eq("id", entry.id);
  }

  async function adjustStations(qt: QueueType, delta: number) {
    const next = Math.min(qt.num_stations, Math.max(0, qt.active_stations + delta));
    await supabase.from("queue_types").update({ active_stations: next }).eq("id", qt.id);
  }

  const todaySummary = useMemo(() => {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    const today = entries.filter((e) => new Date(e.joined_at) >= since);
    const done = today.filter((e) => e.status === "done");
    const noShow = today.filter((e) => e.status === "no_show");
    const waits = done
      .filter((e) => e.called_at)
      .map((e) => (new Date(e.called_at!).getTime() - new Date(e.joined_at).getTime()) / 60000);
    const avgWait = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : 0;
    const noShowRate = done.length + noShow.length > 0
      ? Math.round((noShow.length / (done.length + noShow.length)) * 100)
      : 0;
    return { served: done.length, avgWait, noShowRate };
  }, [entries]);

  if (loading || !store) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <p className="font-body text-ivory/50">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <nav className="flex items-center gap-4 px-6 py-6 max-w-5xl mx-auto">
        <Link to="/dashboard" className="text-ivory/60 hover:text-ivory">
          <ArrowLeft size={20} />
        </Link>
        <span className="font-display text-xl">{store.name}</span>
      </nav>

      <main className="max-w-5xl mx-auto px-6 pb-24">
        <div className="grid sm:grid-cols-2 gap-6">
          {queueTypes.map((qt) => {
            const qtEntries = entries.filter((e) => e.queue_type_id === qt.id);
            const waiting = waitingEntries(qtEntries);
            const called = qtEntries.filter((e) => e.status === "called");
            const free = stationsFree(qtEntries, qt);

            return (
              <div key={qt.id} className="bg-plum/60 rounded-2xl p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="font-display text-2xl">{qt.label}</h2>
                    <p className="font-body text-ivory/50 text-sm">
                      {free} of {qt.active_stations} free · {waiting.length} waiting
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-ink rounded-full px-2 py-1">
                    <button
                      onClick={() => adjustStations(qt, -1)}
                      className="p-1.5 hover:text-marigold"
                      aria-label="Take a station out of service"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="font-body text-xs w-10 text-center">
                      {qt.active_stations}/{qt.num_stations}
                    </span>
                    <button
                      onClick={() => adjustStations(qt, 1)}
                      className="p-1.5 hover:text-marigold"
                      aria-label="Bring a station back into service"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => callNext(qt)}
                  disabled={waiting.length === 0 || free === 0}
                  className="w-full font-body font-semibold bg-marigold text-ink py-3 rounded-lg flex items-center justify-center gap-2 hover:bg-marigolddark transition-colors disabled:opacity-30 disabled:cursor-not-allowed mb-4"
                >
                  <PhoneCall size={18} />
                  {free === 0 ? "No free station" : "Call next"}
                </button>

                {called.length > 0 && (
                  <div className="mb-4 space-y-2">
                    <p className="font-body text-xs uppercase tracking-wide text-marigold">
                      Called — waiting to arrive
                    </p>
                    {called.map((e) => (
                      <div
                        key={e.id}
                        className="flex items-center justify-between bg-ink rounded-lg px-4 py-3"
                      >
                        <span className="font-body">{e.customer_name}</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => markServed(e)}
                            className="p-2 bg-sage/20 text-sage rounded-md hover:bg-sage/30"
                            aria-label="Mark served"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            onClick={() => markNoShow(e)}
                            className="p-2 bg-rose/20 text-rose rounded-md hover:bg-rose/30"
                            aria-label="Mark no-show"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <p className="font-body text-xs uppercase tracking-wide text-ivory/40 mb-2">
                  Waiting
                </p>
                {waiting.length === 0 ? (
                  <p className="font-body text-ivory/30 text-sm py-4 text-center">
                    Nobody waiting right now.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {waiting.map((e, idx) => (
                      <div
                        key={e.id}
                        className="flex items-center justify-between bg-ink/60 rounded-lg px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-display text-marigold w-5 text-center">
                            {idx + 1}
                          </span>
                          <span className="font-body">{e.customer_name}</span>
                        </div>
                        <span className="font-body text-ivory/40 text-xs">
                          {timeAgo(e.joined_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {qt.type === "billing" && waiting.length > 0 && (
                  <p className="font-body text-ivory/30 text-xs mt-3">
                    Next person's estimated wait: ~{estimatedWaitMinutes(1, qt)} min
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 bg-plum/40 rounded-2xl p-6 grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="font-display text-3xl">{todaySummary.served}</p>
            <p className="font-body text-ivory/50 text-xs mt-1">Served today</p>
          </div>
          <div>
            <p className="font-display text-3xl">{todaySummary.avgWait}m</p>
            <p className="font-body text-ivory/50 text-xs mt-1">Avg wait</p>
          </div>
          <div>
            <p className="font-display text-3xl">{todaySummary.noShowRate}%</p>
            <p className="font-body text-ivory/50 text-xs mt-1">No-show rate</p>
          </div>
        </div>
      </main>
    </div>
  );
}
