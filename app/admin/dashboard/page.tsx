import { redirect } from "next/navigation";
import { DEFAULT_ADMIN_HOME } from "@/shared/auth/admin-redirect";

export default function DashboardPage() {
	redirect(DEFAULT_ADMIN_HOME);
}
