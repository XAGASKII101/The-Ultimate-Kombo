import { redirect } from "next/navigation";

export default function PodcastRedirectPage() {
  redirect("/all-access?tab=podcast");
}
