import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Bell, ChevronRight, LogOut, Shirt, Receipt } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { QueueEntry, QueueType, Store } from "../lib/types";
import {
  generateClientToken,
  positionOf,
  estimatedWaitMinutes,
  servingCount,
} from "../lib/queue";

type View = "loading" | "choose" | "name" | "status" | "not-found";

function storageKey(storeId: string) {
  return `queuein_entry_${storeId}`;
}

function playChime() {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Audio not available — ignore.
  }
}

export default function JoinPage() {
  const { storeId } = useParams();
  const [view, setView] = useState<View>("loading");
  const [store, setStore] = useState<Store | null>(null);
  const [queueTypes, setQueueTypes] = useState<QueueType[]>([]);
  const [selectedType, setSelectedType] = useState<QueueType | null>(null);
  const [name, setName] = useState("");
  const [entry, setEntry] = useState<QueueEntry | null>(null);
  const [typeEntries, setTypeEntries] = useState<QueueEntry[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const prevStatus = useRef<string | null>(null);

  useEffect(() => {
    if (!storeId) return;
    (async () => {
      const { data: storeData } = await supabase
        .from("stores")
        .select("*")
        .eq("id", storeId)
        .single();
      if (!storeData) {
        setView("not-found");
        return;
      }
      setStore(storeData as Store);

      const { data: qtData } = await supabase
        .from("queue_types")
        .select("*")
        .eq("store_id", storeId)
        .order("type");
      setQueueTypes((qtData as QueueType[]) ?? []);

      const saved = localStorage.getItem(storageKey(storeId));
      if (saved) {
        const { entryId, queueTypeId } = JSON.parse(saved);
        const { data: existing } = await supabase
          .from("queue_entries")
          .select("*")
          .eq("id", entryId)
          .single();
        const qt = (qtData as QueueType[] | null)?.find((q) => q.id === queueTypeId);
        if (existing && qt && ["waiting", "called"].includes(existing.status)) {
          setEntry(existing as QueueEntry);
          setSelectedType(qt);
          prevStatus.current = existing.status;
          setView("status");
          return;
        }
        localStorage.removeItem(storageKey(storeId));
      }
      setView("choose");
    })();
  }, [storeId]);

  // Subscribe to live updates for the selected queue type once we're in status view.
  useEffect(() => {
    if (view !== "status" || !selectedType) return;

    async function refresh() {
      if (!selectedType) return;
      const { data } = await supabase
        .from("queue_entries")
        .select("*")
        .eq("queue_type_id", selectedType.id);
      setTypeEntries((data as QueueEntry[]) ?? []);
      const mine = (data as QueueEntry[] | undefined)?.find((e) => e.id === entry?.id);
      if (mine) {
        if (prevStatus.current === "waiting" && mine.status === "called") {
          playChime();
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("It's your turn!", {
              body: `${store?.name ?? "The store"} is ready for you.`,
            });
          }
        }
        prevStatus.current = mine.status;
        setEntry(mine);
        if (["done", "no_show", "left"].includes(mine.status) && storeId) {
          localStorage.removeItem(storageKey(storeId));
        }
      }
    }

    refresh();
    const channel = supabase
      .channel(`join-${selectedType.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "queue_entries", filter: `queue_type_id=eq.${selectedType.id}` },
        refresh
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, selectedType?.id]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedType || !storeId) return;
    setSubmitting(true);

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const token = generateClientToken();
    const { data, error } = await supabase
      .from("queue_entries")
      .insert({
        queue_type_id: selectedType.id,
        customer_name: name.trim() || "Guest",
        client_token: token,
        status: "waiting",
      })
      .select()
      .single();

    setSubmitting(false);
    if (error || !data) return;

    localStorage.setItem(
      storageKey(storeId),
      JSON.stringify({ entryId: data.id, queueTypeId: selectedType.id })
    );
    prevStatus.current = "waiting";
    setEntry(data as QueueEntry);
    setView("status");
  }

  async function handleLeave() {
    if (!entry || !storeId) return;
    await supabase.from("queue_entries").update({ status: "left" }).eq("id", entry.id);
    localStorage.removeItem(storageKey(storeId));
    setEntry(null);
    setSelectedType(null);
    setView("choose");
  }

  if (view === "loading") {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <p className="font-body text-ivory/50">Loading…</p>
      </div>
    );
  }

  if (view === "not-found") {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center px-6 text-center">
        <p className="font-body text-ivory/60">
          We couldn't find this store. Ask a staff member to check the QR code.
        </p>
      </div>
    );
  }

  if (view === "choose") {
    return (
      <div className="min-h-screen bg-ink text-ivory flex flex-col items-center justify-center px-6">
        <p className="font-body uppercase tracking-widest text-marigold text-xs mb-2">
          {store?.name}
        </p>
        <h1 className="font-display text-3xl mb-10 text-center">Join a queue</h1>
        <div className="w-full max-w-sm space-y-4">
          {queueTypes.map((qt) => (
            <button
              key={qt.id}
              onClick={() => {
                setSelectedType(qt);
                setView("name");
              }}
              className="w-full bg-plum/60 hover:bg-plum rounded-2xl p-6 flex items-center justify-between transition-colors text-left"
            >
              <span className="flex items-center gap-4">
                {qt.type === "trial_room" ? (
                  <Shirt className="text-marigold" size={28} />
                ) : (
                  <Receipt className="text-marigold" size={28} />
                )}
                <span className="font-display text-xl">{qt.label}</span>
              </span>
              <ChevronRight className="text-ivory/40" size={20} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (view === "name" && selectedType) {
    return (
      <div className="min-h-screen bg-ink text-ivory flex flex-col items-center justify-center px-6">
        <h1 className="font-display text-2xl mb-1 text-center">{selectedType.label}</h1>
        <p className="font-body text-ivory/50 text-sm mb-8">What's your name?</p>
        <form onSubmit={handleJoin} className="w-full max-w-sm space-y-4">
          <input
            autoFocus
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full bg-plum/60 text-ivory rounded-xl px-5 py-4 font-body text-lg outline-none border border-ivory/10 focus:border-marigold"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full font-body font-semibold bg-marigold text-ink py-4 rounded-xl text-lg hover:bg-marigolddark transition-colors disabled:opacity-50"
          >
            {submitting ? "Joining…" : "Join queue"}
          </button>
          <button
            type="button"
            onClick={() => setView("choose")}
            className="w-full font-body text-ivory/40 text-sm py-1"
          >
            Back
          </button>
        </form>
      </div>
    );
  }

  if (view === "status" && entry && selectedType) {
    const isCalled = entry.status === "called";
    const isDone = entry.status === "done";
    const isGone = ["no_show", "left"].includes(entry.status);
    const position = positionOf(entry, typeEntries);
    const occupied = servingCount(typeEntries);

    return (
      <div className="min-h-screen bg-ink text-ivory flex flex-col items-center justify-center px-6 text-center">
        <p className="font-body uppercase tracking-widest text-marigold text-xs mb-2">
          {store?.name} · {selectedType.label}
        </p>

        {isDone ? (
          <>
            <p className="font-display text-3xl mb-3">You're all set</p>
            <p className="font-body text-ivory/50">Thanks for visiting {store?.name}.</p>
          </>
        ) : isGone ? (
          <>
            <p className="font-display text-3xl mb-3">You've left the queue</p>
            <button
              onClick={() => setView("choose")}
              className="font-body font-semibold bg-marigold text-ink px-6 py-3 rounded-full mt-4 hover:bg-marigolddark transition-colors"
            >
              Join again
            </button>
          </>
        ) : isCalled ? (
          <>
            <div className="your-turn-ring rounded-full bg-marigold w-40 h-40 flex items-center justify-center mb-6">
              <Bell className="text-ink" size={56} />
            </div>
            <p className="font-display text-4xl mb-2">It's your turn!</p>
            <p className="font-body text-ivory/60">Head to the {selectedType.label.toLowerCase()} now.</p>
          </>
        ) : selectedType.type === "trial_room" ? (
          <>
            <p className="font-display text-8xl leading-none mb-4">{position}</p>
            <p className="font-body text-ivory/60 text-lg mb-1">your place in line</p>
            <p className="font-body text-ivory/40 text-sm">
              {occupied} of {selectedType.active_stations} rooms occupied right now
            </p>
          </>
        ) : (
          <>
            <p className="font-display text-8xl leading-none mb-4">{position}</p>
            <p className="font-body text-ivory/60 text-lg mb-1">people ahead of you</p>
            <p className="font-body text-ivory/40 text-sm">
              Estimated wait: ~{estimatedWaitMinutes(position, selectedType)} min
            </p>
          </>
        )}

        {!isDone && !isGone && (
          <button
            onClick={handleLeave}
            className="font-body text-ivory/30 hover:text-ivory/60 text-sm flex items-center gap-1.5 mt-12"
          >
            <LogOut size={14} /> Leave this queue
          </button>
        )}
      </div>
    );
  }

  return null;
}
