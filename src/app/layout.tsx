import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils"; 

// Font configure kar rahe hain
const jakarta = Plus_Jakarta_Sans({ 
  subsets: ["latin"],
  variable: "--font-jakarta", // Tailwind ke liye variable
  weight: ["400", "500", "600", "700"], // Regular, Medium, SemiBold, Bold
});

export const viewport: Viewport = {
  themeColor: "#0B1121",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Ashapura Builders",
  description: "Modern construction management software",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Ashapura Builders",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/fav.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

import { Toaster } from "sonner";

import { ThemeProvider } from "@/components/ThemeProvider";
import SplashScreen from "@/components/SplashScreen";
import PWARegister from "@/components/PWARegister";
import { Analytics } from "@vercel/analytics/react";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={cn(
          "min-h-screen bg-slate-50 font-sans text-slate-900 antialiased dark:bg-slate-950 dark:text-slate-50",
          jakarta.variable // Font ko inject kar diya
        )}
        style={{ fontFamily: 'var(--font-jakarta)' }} // Apply directly
      >
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <PWARegister />
          <SplashScreen />
          {children}
          <Analytics />
          <Toaster
            position="top-right"
            richColors
            toastOptions={{
              className: "dark:bg-[#0B1121] dark:border-[rgba(255,255,255,0.1)] dark:text-[#f8fafc] bg-white border-slate-200 text-slate-900",
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}