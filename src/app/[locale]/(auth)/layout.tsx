import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LanguageSwitcher } from "~/components/layout/LanguageSwitcher";
import hourglass from "~/images/hourglass.webp";

export default async function AuthLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth");
  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-6xl content-center gap-x-16 gap-y-8 px-5 py-12 md:grid-cols-2 md:items-center md:px-10">
      <div className="absolute right-3 top-3">
        <LanguageSwitcher />
      </div>
      <div className="space-y-4">
        <Image
          src={hourglass}
          alt=""
          priority
          unoptimized
          className="h-auto w-32 rounded-xl md:w-64"
        />
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Status Check</h1>
        <p className="max-w-md text-lg text-muted-foreground">{t("lead")}</p>
      </div>
      <div className="w-full max-w-md space-y-6 md:justify-self-end">{children}</div>
    </main>
  );
}
