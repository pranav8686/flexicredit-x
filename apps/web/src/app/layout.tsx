import type React from "react";
import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Manrope, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { FlexiStoreProvider } from "@/context/FlexiStoreContext";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-heading",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://flexicredit-x.web.app"),
  title: "FlexiCredit — Money, made more predictable.",
  description:
    "Understand irregular income, prepare for uncertain months, build flexible budgets, and simulate sustainable repayment plans with FlexiCredit X.",
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.svg",
    apple: "/icon.svg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FlexiCredit",
  },
  openGraph: {
    title: "FlexiCredit — Money, made more predictable.",
    description:
      "Cash-flow planning, volatility insights, budgeting, and simulated repayment stress testing designed around variable earnings.",
    type: "website",
    images: ["/og-preview.svg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0D3B2E",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }): React.ReactNode {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} ${devanagari.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased bg-ivory text-ink">
        <FlexiStoreProvider>{children}</FlexiStoreProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function() {});
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
