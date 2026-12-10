import Link from "next/link";
import { DRILLS } from "@/lib/content";

export default function Drills() {
  return (
    <>
      <h1>Drills by question type</h1>
      <p className="muted">Short practice on one weak area, using questions from the reading tests.</p>
      <div className="grid">
        {Object.entries(DRILLS).map(([type, name]) => (
          <Link key={type} href={`/drills/${type}`} className="card tile"><h2>{name}</h2><span>Practise →</span></Link>
        ))}
      </div>
    </>
  );
}
