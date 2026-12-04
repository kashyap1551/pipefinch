import { redirect } from "next/navigation";
import { EXAMPLE_IDS } from "@/lib/demo/examples";

/** The profile screen is part of "Find leads" now. An old link, with or without an example, still arrives there. */
export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const { example } = await searchParams;
  const known = EXAMPLE_IDS.find((id) => id === example);
  redirect(known ? `/start?example=${known}` : "/start");
}
