import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ClinicProvider } from "@/components/ClinicProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ClinicFlow — Admin Portal",
  description: "Clinical-grade token management, queue bottlenecks, staff roles, doctors, and kiosk administration.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F7F8] text-[#141418]" suppressHydrationWarning>
        <ClinicProvider>{children}</ClinicProvider>
      </body>
    </html>
  );
}
