import type { Metadata } from "next";
import { Sidebar } from "@/components/nav/sidebar";
import { config } from "@/lib/config";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: config.appName,
  description: config.appTagline,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Sets the `dark` class before paint so there's no flash of the wrong theme. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
      </head>
      <body className="antialiased">
        <div className="flex min-h-screen flex-col md:flex-row">
          <Sidebar appName={config.appName} />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
        </div>
      </body>
    </html>
  );
}
