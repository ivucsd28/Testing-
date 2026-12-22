import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { Prompt } from "@/components/Prompt";
import { Footer, Header, Notices } from "@/components/Shell";
import { StoreProvider } from "@/components/Store";
import companies from "@/data/companies.json";
import "./globals.css";

const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--mono" });

export const metadata: Metadata = {
  title: { default: "SIC startup jobs", template: "%s | SIC startup jobs" },
  description: "Startups, what they build, how they're funded and every role they have open.",
};
export const viewport: Viewport = { themeColor: "#0b0a0f", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={mono.variable}>
      <body>
        <StoreProvider>
          <a className="skip" href="#main">Skip to content</a>
          <Header />
          <main id="main" className="wrap">{children}</main>
          <Prompt companies={companies.map((c) => [c.id, c.name])} />
          <Footer />
          <Notices />
        </StoreProvider>
      </body>
    </html>
  );
}
