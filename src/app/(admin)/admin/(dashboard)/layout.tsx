import { AdminTopNav } from "@/components/admin-top-nav";

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-zinc-50">
      <AdminTopNav />
      <div className="mx-auto max-w-5xl p-6">{children}</div>
    </div>
  );
}
