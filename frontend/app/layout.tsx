import "./globals.css";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Doc Intelligence · live demo",
  description: "Upload, process, and chat with documents",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-6 md:px-6">
          {children}
        </main>
      </body>
    </html>
  );
}
