import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Inter, JetBrains_Mono } from "next/font/google";
import "@motif-ui/react/themes/default-theme.css";
import "./styles/motif-dark.css";
import "./styles/tokens.css";
import "./styles/base.css";
import AppProviders from "../components/providers/AppProviders";
import { LOCALE_COOKIE, isLocale, translate, DEFAULT_LOCALE, type Locale } from "../lib/i18n";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-mono" });

async function cookieLocale(): Promise<Locale> {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Agent Workbench", description: translate(await cookieLocale(), "meta.description") };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // First render in the language the user picked last time (the cookie mirrors the setting).
  const locale = await cookieLocale();
  return (
    <html lang={locale} className={`${inter.variable} ${mono.variable}`}>
      <head>
        {/* Icon font for Motif UI components (baseIconClass="material-symbols-outlined") */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0..1,0&display=block"
        />
      </head>
      <body>
        <AppProviders initialLanguage={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
