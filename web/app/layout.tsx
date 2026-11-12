import type { Metadata } from "next";
import { themeScript } from "../lib/theme";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aer Iași | Calitatea aerului, pe înțelesul tău",
  description: "Explorează istoricul PM10 și PM2,5 în Iași: măsurători reale de la trei stații, grafice zilnice, tipare orare și explicații clare pentru fiecare indicator.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ro" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body>{children}</body></html>;
}
