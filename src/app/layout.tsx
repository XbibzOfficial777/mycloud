import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_URL 
  ? `https://${process.env.VERCEL_URL}` 
  : process.env.NETLIFY_URL 
    ? `https://${process.env.NETLIFY_URL}` 
    : "http://localhost:3000";

export const metadata: Metadata = {
  title: {
    default: "WebCloud - Cloud Storage & URL Shortener",
    template: "%s | WebCloud",
  },
  description: "Upload, simpan, dan bagikan file dengan mudah. Buat link pendek dengan statistik lengkap. Cloud storage modern dengan tampilan yang elegan.",
  keywords: ["cloud storage", "file upload", "share files", "web cloud", "url shortener", "link shortener", "short link", "statistik link"],
  authors: [{ name: "WebCloud Team" }],
  creator: "WebCloud",
  publisher: "WebCloud",
  metadataBase: new URL(siteUrl),
  icons: {
    icon: "/animations/link.lottie",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: siteUrl,
    title: "WebCloud - Cloud Storage & URL Shortener",
    description: "Upload, simpan, dan bagikan file dengan mudah. Buat link pendek dengan statistik lengkap.",
    siteName: "WebCloud",
    images: [
      {
        url: "/og-image.png",
        width: 1344,
        height: 768,
        alt: "WebCloud - Cloud Storage & URL Shortener",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "WebCloud - Cloud Storage & URL Shortener",
    description: "Upload, simpan, dan bagikan file dengan mudah. Buat link pendek dengan statistik lengkap.",
    images: ["/og-image.png"],
    creator: "@webcloud",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    // Add your verification codes here if needed
    // google: "your-google-verification-code",
    // yandex: "your-yandex-verification-code",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Vercel Analytics - Auto-injected */}
        {/* Netlify Analytics - Auto-injected */}
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
