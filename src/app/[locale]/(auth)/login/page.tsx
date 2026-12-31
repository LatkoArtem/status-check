import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { DemoAccounts } from "~/components/auth/DemoAccounts";
import { LoginForm } from "~/components/auth/LoginForm";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("loginTitle") };
}

export default async function LoginPage({ params }: Props) {
  const { locale } = await params;
  // On GitHub Pages there is nobody to sign in, only the invented team.
  if (process.env.NEXT_PUBLIC_DEMO === "1") return <DemoAccounts />;

  // DEMO_DATA is read on each request, not baked in at build time.
  await connection();
  const t = await getTranslations({ locale, namespace: "auth" });
  return (
    <>
      <LoginForm />
      <div className="mt-6 border-t border-border pt-6">
        {process.env.DEMO_DATA === "1" ? (
          <DemoAccounts />
        ) : (
          <div className="rounded-md bg-selected p-4 text-sm">
            <p className="font-semibold">{t("demo.elsewhere")}</p>
            <a
              href={`https://latkoartem.github.io/status-check/${locale}/login/`}
              className="link mt-1 inline-block underline underline-offset-4"
            >
              {t("demo.link")}
            </a>
          </div>
        )}
      </div>
    </>
  );
}
