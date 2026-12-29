import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { INTRO } from "@/lib/data";

// The site's one typeface, set once on <body>. Next.js downloads it at build
// time, so visitors never make a request to Google.
const schibsted = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: { default: "Jacques du Toit | .NET backend developer", template: "%s | Jacques du Toit" },
  description: `${INTRO.name}, ${INTRO.role}. ${INTRO.lead}`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={schibsted.variable}>
      <body>
        <a href="#content" className="skip">Skip to content</a>
        <Header />
        {children}
      </body>
    </html>
  );
}
