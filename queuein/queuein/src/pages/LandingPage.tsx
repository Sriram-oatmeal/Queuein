import { Link } from "react-router-dom";
import { Watch, Smartphone, Bell } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-ink text-ivory">
      <nav className="flex items-center justify-between px-6 py-6 max-w-5xl mx-auto">
        <span className="font-display text-2xl tracking-tight">QueueIn</span>
        <Link
          to="/auth"
          className="font-body text-sm font-semibold border border-ivory/20 px-4 py-2 rounded-full hover:border-marigold hover:text-marigold transition-colors"
        >
          Store login
        </Link>
      </nav>

      <main className="max-w-3xl mx-auto px-6 pt-16 pb-24 text-center">
        <p className="font-body text-marigold text-sm font-semibold tracking-wide uppercase mb-4">
          For fashion retailers
        </p>
        <h1 className="font-display text-5xl sm:text-6xl leading-[1.05] mb-6">
          Nobody likes standing in line to try on a shirt.
        </h1>
        <p className="font-body text-ivory/70 text-lg max-w-xl mx-auto mb-10">
          QueueIn turns trial rooms and billing counters into a virtual line. Customers
          scan a code, see where they stand, and get pulled back the moment it's their
          turn — no app download, no standing around.
        </p>
        <Link
          to="/auth"
          className="inline-block font-body font-semibold bg-marigold text-ink px-8 py-4 rounded-full text-lg hover:bg-marigolddark transition-colors"
        >
          Set up your store
        </Link>

        <div className="grid sm:grid-cols-3 gap-6 mt-20 text-left">
          <div className="bg-plum/60 rounded-2xl p-6">
            <Smartphone className="text-marigold mb-3" size={28} />
            <p className="font-display text-xl mb-2">Scan, no app</p>
            <p className="font-body text-ivory/60 text-sm">
              One QR code at the door. Opens in the browser — nothing to install.
            </p>
          </div>
          <div className="bg-plum/60 rounded-2xl p-6">
            <Watch className="text-marigold mb-3" size={28} />
            <p className="font-display text-xl mb-2">Live position</p>
            <p className="font-body text-ivory/60 text-sm">
              Customers see exactly how many people are ahead, updated in real time.
            </p>
          </div>
          <div className="bg-plum/60 rounded-2xl p-6">
            <Bell className="text-marigold mb-3" size={28} />
            <p className="font-display text-xl mb-2">Alerted in time</p>
            <p className="font-body text-ivory/60 text-sm">
              A notification fires the moment a room or counter opens up for them.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
