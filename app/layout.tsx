import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Header, Notices } from "@/components/Shell";
import { StoreProvider } from "@/components/Store";
import "./globals.css";

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--mono", weight: ["400", "500", "700"] });
const sans = IBM_Plex_Sans({ subsets: ["latin"], variable: "--sans", weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  title: { default: "SIC startup jobs", template: "%s | SIC startup jobs" },
  description: "Startups, what they build, how they're funded and every role they have open.",
};
export const viewport: Viewport = { themeColor: "#0b0a0f", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${mono.variable} ${sans.variable}`}>
      <body>
        <StoreProvider>
          <a className="skip" href="#main">Skip to content</a>
          <Header />
          <main id="main" className="wrap">{children}</main>
          <footer className="wrap foot">
            <p>Startup Incubator Club. Roles come from each company&apos;s own job board and may change without notice.</p>
            <a href="/api/data">Download all data (JSON)</a>
          </footer>
          <Notices />
        </StoreProvider>
      </body>
    </html>
  );
}
