import Library from "@/components/Library";
import { listSets } from "@/lib/sets";

export default function Home() {
  return <Library sets={listSets()} />;
}
