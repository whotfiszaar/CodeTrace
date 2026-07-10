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

export const metadata: Metadata = {
  title: "pyTrace — Python Code Visualizer, Debugger & Profiler",
  description:
    "Watch Python code execute line-by-line in your browser. Inspect variables, the call stack, profiling data, and data structures in real time. Powered by Pyodide.",
  keywords: [
    "Python",
    "visualizer",
    "debugger",
    "profiler",
    "code visualization",
    "Pyodide",
    "education",
  ],
  authors: [{ name: "pyTrace" }],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
  openGraph: {
    title: "pyTrace — Python Code Visualizer",
    description: "Watch Python code execute line-by-line in your browser.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground overflow-hidden`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
