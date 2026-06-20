import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, Plus, Settings, QrCode, ListChecks } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import type { Store } from "../lib/types";

export default function DashboardPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadStores() {
    setLoading(true);
    const { data, error } = await supabase
      .from("stores")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setStores(data as Store[]);
    setLoading(false);
  }

  useEffect(() => {
    loadStores();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setCreating(true);
    setError(null);

    const { data: store, error: storeError } = await supabase
      .from("stores")
      .insert({ name, address, owner_id: user.id })
      .select()
      .single();

    if (storeError || !store) {
      setError(storeError?.message ?? "Could not create store.");
      setCreating(false);
      return;
    }

    const { error: queueError } = await supabase.from("queue_types").insert([
      {
        store_id: store.id,
        type: "trial_room",
        label: "Trial Room",
        num_stations: 2,
        active_stations: 2,
        avg_service_minutes: 8,
      },
      {
        store_id: store.id,
        type: "billing",
        label: "Billing Counter",
        num_stations: 1,
        active_stations: 1,
        avg_service_minutes: 4,
      },
    ]);

    setCreating(false);
    if (queueError) {
      setError(queueError.message);
      return;
    }

    setName("");
    setAddress("");
    setShowForm(false);
    navigate(`/dashboard/store/${store.id}/manage`);
  }

  return (
    <div className="min-h-screen bg-ink text-ivory">
      <nav className="flex items-center justify-between px-6 py-6 max-w-4xl mx-auto">
        <span className="font-display text-2xl">QueueIn</span>
        <button
          onClick={() => signOut()}
          className="font-body text-sm text-ivory/60 hover:text-ivory flex items-center gap-2"
        >
          <LogOut size={16} /> Sign out
        </button>
      </nav>

      <main className="max-w-4xl mx-auto px-6 pb-24">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-3xl">Your stores</h1>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="font-body font-semibold bg-marigold text-ink px-5 py-2.5 rounded-full flex items-center gap-2 hover:bg-marigolddark transition-colors"
          >
            <Plus size={18} /> New store
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="bg-plum/60 rounded-2xl p-6 mb-8 space-y-4"
          >
            <div>
              <label className="font-body text-xs text-ivory/60 mb-1 block">Store name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Verve Fashion, Phoenix Mall"
                className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
              />
            </div>
            <div>
              <label className="font-body text-xs text-ivory/60 mb-1 block">Address (optional)</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, area, city"
                className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
              />
            </div>
            {error && <p className="font-body text-rose text-sm">{error}</p>}
            <button
              type="submit"
              disabled={creating}
              className="font-body font-semibold bg-marigold text-ink px-6 py-3 rounded-lg hover:bg-marigolddark transition-colors disabled:opacity-50"
            >
              {creating ? "Creating…" : "Create store"}
            </button>
            <p className="font-body text-ivory/40 text-xs">
              We'll set up a Trial Room queue and a Billing queue with sensible defaults —
              you can adjust station counts and timing in store settings.
            </p>
          </form>
        )}

        {loading ? (
          <p className="font-body text-ivory/50">Loading…</p>
        ) : stores.length === 0 ? (
          <div className="bg-plum/40 rounded-2xl p-10 text-center">
            <p className="font-display text-xl mb-2">No stores yet</p>
            <p className="font-body text-ivory/50 text-sm">
              Create your first store to get a QR code your customers can scan.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {stores.map((store) => (
              <div key={store.id} className="bg-plum/60 rounded-2xl p-6">
                <p className="font-display text-xl mb-1">{store.name}</p>
                {store.address && (
                  <p className="font-body text-ivory/50 text-sm mb-4">{store.address}</p>
                )}
                <div className="flex gap-2 flex-wrap mt-4">
                  <Link
                    to={`/dashboard/store/${store.id}/manage`}
                    className="font-body text-sm font-semibold bg-marigold text-ink px-4 py-2 rounded-full flex items-center gap-1.5 hover:bg-marigolddark transition-colors"
                  >
                    <ListChecks size={15} /> Manage queue
                  </Link>
                  <Link
                    to={`/dashboard/store/${store.id}/poster`}
                    className="font-body text-sm font-semibold border border-ivory/20 px-4 py-2 rounded-full flex items-center gap-1.5 hover:border-marigold hover:text-marigold transition-colors"
                  >
                    <QrCode size={15} /> QR poster
                  </Link>
                  <Link
                    to={`/dashboard/store/${store.id}/setup`}
                    className="font-body text-sm font-semibold border border-ivory/20 px-4 py-2 rounded-full flex items-center gap-1.5 hover:border-marigold hover:text-marigold transition-colors"
                  >
                    <Settings size={15} /> Settings
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
