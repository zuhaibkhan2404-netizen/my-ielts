import { redirect } from "next/navigation";
import { LoginForm } from "@/components/Actions";
import { currentUser } from "@/lib/auth";

export default async function Page() {
  if (await currentUser()) redirect("/");
  return <LoginForm needsCode={!!process.env.SIGNUP_CODE} />;
}
