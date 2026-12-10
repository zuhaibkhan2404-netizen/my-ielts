import Results from "@/components/Results";
import { listSets } from "@/lib/sets";

export default function Page() {
  return <Results sets={listSets()} />;
}
