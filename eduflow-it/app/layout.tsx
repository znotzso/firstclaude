import type { Metadata } from "next";
import { Be_Vietnam_Pro, Mulish, Spline_Sans_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const headline = Mulish({
  variable: "--font-mulish",
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700", "800"],
});

// DESIGN.md names Instrument Sans for body text, but it has no Vietnamese
// glyphs (ạ, ầ, ờ…). Be Vietnam Pro is a close neo-grotesque that does.
const body = Be_Vietnam_Pro({
  variable: "--font-bevn",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const code = Spline_Sans_Mono({
  variable: "--font-spline",
  subsets: ["latin"],
  weight: ["500"],
});

export const metadata: Metadata = {
  title: { default: "EduFlow IT", template: "%s · EduFlow IT" },
  description:
    "Quản lý vòng đời ý tưởng chương trình đào tạo CNTT cho Cá nhân và Doanh nghiệp.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${headline.variable} ${body.variable} ${code.variable} h-full`}
    >
      <head>
        {/* eslint-disable-next-line @next/next/no-page-custom-font, @next/next/google-font-display -- icon font: "block" hides ligature names until glyphs load */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,400,0..1,0&display=block"
        />
      </head>
      <body className="min-h-full bg-surface text-on-surface">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
