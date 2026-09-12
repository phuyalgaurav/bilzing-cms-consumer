import type { Metadata } from "next";
import "./globals.css";
import { ScrollReveal } from "@/components/scroll-reveal";
export const metadata: Metadata = { title: "Bilzing", description: "A site powered by Bilzing." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en" data-scroll-behavior="smooth"><body>{children}<ScrollReveal /></body></html>; }
