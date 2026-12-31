import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import localFont from "next/font/local";
import { ThemeProvider } from "~/components/theme-provider";
import { TRPCReactProvider } from "~/trpc/react";
import { Toaster } from "~/components/ui/Toaster";
import { routing } from "~/i18n/routing";
import { NAV_SCRIPT } from "~/store/nav";
import "~/app/globals.css";

// Two files of one font, so that an English page needs only the first. The names of
// the ranges are in the CSS that comes with them.
const latin = localFont({
  src: "../../fonts/noto-sans-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-latin",
});
const cyrillic = localFont({
  src: "../../fonts/noto-sans-cyrillic-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-cyrillic",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0301, U+0400-045F, U+0490-0491, U+2116" }],
});

type Props = { params: Promise<{ locale: string }> };

export const generateStaticParams = () =>
  routing.locales.map((locale) => ({ locale }));

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "common" });
  // Pages can override `title` via their own metadata; this is the fallback.
  return {
    title: { default: "Status Check", template: "%s — Status Check" },
    description: t("appDescription"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Props & { children: React.ReactNode }) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as "uk" | "en")) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning className={`${latin.variable} ${cyrillic.variable}`}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: NAV_SCRIPT }} />
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            disableTransitionOnChange
          >
            <TRPCReactProvider>
              {children}
              <Toaster />
            </TRPCReactProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
