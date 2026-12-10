"use client";
export default function Error({ reset }: { reset: () => void }) {
  return <div className="card intro"><h1>Something went wrong</h1><p className="muted">Please try again. If you run this site, check the server logs and that DATABASE_URL is set.</p><button className="btn" onClick={reset}>Retry</button></div>;
}
