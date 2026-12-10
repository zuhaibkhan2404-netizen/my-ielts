import { redirect } from "next/navigation";
import { LoginForm } from "@/components/Actions";
import { currentUser } from "@/lib/auth";

export default async function Page() {
  if ((await currentUser()).role === "admin") redirect("/admin");
  return <LoginForm />;
}
