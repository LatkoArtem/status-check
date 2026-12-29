import { getTranslations } from "next-intl/server";
import { RegisterForm } from "~/components/auth/RegisterForm";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("registerTitle") };
}

export default function RegisterPage() {
  return <RegisterForm />;
}
