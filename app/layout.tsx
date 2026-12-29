import { QueryProvider } from "@/providers/query-providers";
import { ThemeProvider } from "@/theme/theme-provider";
import type { Metadata } from "next";
import Inter from "next/font/local";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { FormFeedback } from "@/components/ui/form-feedback";

const inter = Inter({
  src: "./Inter.ttf",
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Gym Website",
  description: "Train Hard - Stay Strong",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
        (function() {
          const variant = localStorage.getItem("theme-variant");

          if (variant) document.documentElement.classList.add("theme-" + variant);
        })();
      `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <QueryProvider><FormFeedback>{children}</FormFeedback></QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
