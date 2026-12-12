import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import SoundEffects from "@/components/shared/SoundEffects";
import { THEME_SCRIPT } from "@/lib/theme/theme";
import "./globals.css";

// rounded, friendly type to match the soft pink theme (ark, 2026-12-13)
const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Evelyn's Card",
  description: "Turn a lesson PDF into a clean, printable reviewer with the AI you choose.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff4f9" },
    { media: "(prefers-color-scheme: dark)", color: "#2a0b1d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-theme="light" className={`${fredoka.variable} ${nunito.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        {children}
        <SoundEffects />
      </body>
    </html>
  );
}
