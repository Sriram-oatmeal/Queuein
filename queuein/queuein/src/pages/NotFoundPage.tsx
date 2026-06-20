import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-ink flex flex-col items-center justify-center px-6 text-center">
      <p className="font-display text-7xl text-ivory mb-4">404</p>
      <p className="font-body text-ivory/60 mb-8">This page isn't here.</p>
      <Link
        to="/"
        className="font-body font-semibold bg-marigold text-ink px-6 py-3 rounded-full hover:bg-marigolddark transition-colors"
      >
        Go home
      </Link>
    </div>
  );
}
