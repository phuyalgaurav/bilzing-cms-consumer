import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Bilzing", description: "A site powered by Bilzing." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" data-scroll-behavior="smooth"><body>{children}</body></html>; }
