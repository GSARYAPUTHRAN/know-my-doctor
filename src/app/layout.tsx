import type { Metadata, Viewport } from "next";
import { Libre_Caslon_Display, Hanken_Grotesk, DM_Mono } from "next/font/google";
import "./globals.css";

const caslon = Libre_Caslon_Display({ variable: "--font-caslon", weight: "400", subsets: ["latin"] });
const hanken = Hanken_Grotesk({ variable: "--font-hanken", weight: ["400", "500"], subsets: ["latin"] });
const dmMono = DM_Mono({ variable: "--font-dmmono", weight: ["400", "500"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Know My Doctor", template: "%s · Know My Doctor" },
  description: "Scan your doctor's code to see their medical registration, degrees and where they practise.",
};

export const viewport: Viewport = { themeColor: "#f4efe6" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={`${caslon.variable} ${hanken.variable} ${dmMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
