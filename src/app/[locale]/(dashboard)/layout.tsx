import { Sidebar } from "~/components/layout/Sidebar";
import { Header } from "~/components/layout/Header";
import { Controls } from "~/components/layout/Controls";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh bg-background pb-14 md:pb-0">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex flex-1 flex-col">
          <Controls>{children}</Controls>
        </main>
      </div>
    </div>
  );
}
