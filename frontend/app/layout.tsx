import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Navigation from "@/components/Navigation";
import { DatasetBanner } from "@/components/DatasetBanner";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TBM Bodenschicht-Analyse",
  description: "Gauß-Punkt Schichtanalyse für TBM-Simulation",
};

// Legt das gemeinsame Seitenlayout mit Navigationsleiste und Hauptinhalt fest.
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="de"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="h-full flex">
        <aside className="w-[200px] flex-shrink-0 h-screen sticky top-0">
          <Navigation />
        </aside>
        <main className="flex-1 overflow-auto bg-gray-50 min-h-screen">
          <DatasetBanner />
          {children}
        </main>
      </body>
    </html>
  );
}
