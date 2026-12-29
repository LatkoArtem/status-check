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
      {process.env.DEMO_DATA === "1" ? (
        <DemoAccounts />
      ) : (
        <p className="text-muted-foreground">
          {t("demo.elsewhere")}{" "}
          <a
            href={`https://latkoartem.github.io/status-check/${locale}/login/`}
            className="text-foreground underline underline-offset-4"
          >
            {t("demo.link")}
          </a>
        </p>
      )}
      <LoginForm />
    </>
  );
}
