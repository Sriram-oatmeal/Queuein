import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function AuthPage() {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result = mode === "signin" ? await signIn(email, password) : await signUp(email, password);
    setSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    if (mode === "signup") {
      setError("Account created. Check your email if confirmation is required, then sign in.");
      setMode("signin");
      return;
    }
    navigate("/dashboard");
  }

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <Link to="/" className="font-display text-2xl text-ivory block text-center mb-8">
          QueueIn
        </Link>
        <div className="bg-plum/60 rounded-2xl p-8">
          <h1 className="font-display text-2xl text-ivory mb-1">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="font-body text-ivory/50 text-sm mb-6">
            {mode === "signin" ? "Sign in to manage your store's queues." : "Set up a store in a couple of minutes."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="font-body text-xs text-ivory/60 mb-1 block">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
                placeholder="you@yourstore.com"
              />
            </div>
            <div>
              <label className="font-body text-xs text-ivory/60 mb-1 block">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-ink text-ivory rounded-lg px-4 py-3 font-body outline-none border border-ivory/10 focus:border-marigold"
                placeholder="At least 6 characters"
              />
            </div>

            {error && <p className="font-body text-rose text-sm">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full font-body font-semibold bg-marigold text-ink py-3 rounded-lg hover:bg-marigolddark transition-colors disabled:opacity-50"
            >
              {submitting ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
            </button>
          </form>

          <button
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
            }}
            className="w-full text-center font-body text-sm text-ivory/50 hover:text-ivory mt-5"
          >
            {mode === "signin" ? "New store? Create an account" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}
