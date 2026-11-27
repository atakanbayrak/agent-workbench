import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "@motif-ui/react/themes/default-theme.css";
import "./styles/motif-dark.css";
import "./styles/tokens.css";
import "./styles/base.css";
import AppProviders from "../components/providers/AppProviders";

const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin", "latin-ext"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Agent Workbench",
  description: "Jira veya kendi işlerini Claude agent ile çalıştır, graph üzerinde izle, review et.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${inter.variable} ${mono.variable}`}>
      <head>
        {/* Icon font for Motif UI components (baseIconClass="material-symbols-outlined") */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,400,0..1,0&display=block"
        />
      </head>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
