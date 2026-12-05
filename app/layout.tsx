import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/components/I18n";
import { WalletProvider } from "@/lib/wallet";
import { ReportProvider } from "@/lib/report-store";
import { Shell } from "@/components/Shell";
import en from "@/lib/i18n/en";

const plex = IBM_Plex_Sans({ subsets: ["latin", "latin-ext", "cyrillic"], weight: ["400", "500", "600", "700"], variable: "--font-plex" });
const mono = IBM_Plex_Mono({ subsets: ["latin", "cyrillic"], weight: ["400", "500", "600"], variable: "--font-plex-mono" });
const arab = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600"], variable: "--font-plex-ar" });

export const metadata: Metadata = {
  title: en.meta.title,
  description: en.meta.description,
  metadataBase: new URL("https://ballast.kutluhaneth.com"),
  openGraph: { title: en.meta.title, description: en.meta.description, images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: en.meta.title, description: en.meta.description, images: ["/og.png"] },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plex.variable} ${mono.variable} ${arab.variable}`}>
      <body>
        <I18nProvider>
          <WalletProvider>
            <ReportProvider>
              <Shell>{children}</Shell>
            </ReportProvider>
          </WalletProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
