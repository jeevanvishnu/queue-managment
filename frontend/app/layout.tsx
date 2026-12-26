import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { ClinicProvider } from "@/components/ClinicProvider";
import { StoreProvider } from "@/lib/store/StoreProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Metro Starcare — Token System",
  description: "Metro Starcare Dubai, UAE — Queue token management, staff workflow, and admin console.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F7F8] text-[#141418]" suppressHydrationWarning>
        <StoreProvider>
          <ClinicProvider>{children}</ClinicProvider>
          <Toaster
            position="top-right"
            richColors
            closeButton
            toastOptions={{
              classNames: {
                toast: "pr-10!",
                closeButton: "left-auto! right-3! top-1/2! -translate-y-1/2! translate-x-0!",
              },
            }}
          />
        </StoreProvider>
      </body>
    </html>
  );
}
