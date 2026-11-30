import { Geist, Geist_Mono, IBM_Plex_Sans } from "next/font/google";

export const geist = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex",
  subsets: ["latin"],
});

export const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const fontVariables = `${geist.variable} ${ibmPlexSans.variable} ${geistMono.variable}`;
