import { redirect } from "next/navigation";

/**
 * Everything pre-launch lives on the single landing page, so this route points
 * at its section. Give it real content when the full multi-page site is built.
 */
export default function Page() {
  redirect("/#partnership");
}
