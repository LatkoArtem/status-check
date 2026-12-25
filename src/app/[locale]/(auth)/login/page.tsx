import { getTranslations } from "next-intl/server";
import { LoginForm } from "~/components/auth/LoginForm";

// DEMO_DATA is read on each request, not baked in at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const t = await getTranslations("auth");
  return { title: `${t("loginTitle")} — Status Check` };
}

export default async function LoginPage() {
  const t = await getTranslations("auth");
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-border bg-card p-8 shadow-sm">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Status Check
          </h1>
          <p className="text-sm text-muted-foreground">{t("loginSubtitle")}</p>
        </div>
        <LoginForm demo={process.env.DEMO_DATA === "1"} />
      </div>
    </div>
  );
}
