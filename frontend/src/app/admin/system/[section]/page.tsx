import { redirect } from "next/navigation";

/** The working settings screens are all inside System Management. */
export default function SystemSectionPage() {
  redirect("/admin/modules/system-management");
}
