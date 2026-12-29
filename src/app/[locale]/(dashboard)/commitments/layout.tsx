import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("commitments") };
}

export default function CommitmentsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
