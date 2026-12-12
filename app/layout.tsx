import type { Metadata } from "next";
import { Sidebar } from "@/components/nav/sidebar";
import { CommandPaletteProvider } from "@/components/nav/command-palette";
import { ShortcutsHelpProvider } from "@/components/nav/shortcuts-help";
import { ToastProvider } from "@/components/ui/toast";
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
        <ToastProvider>
          <ShortcutsHelpProvider>
            <CommandPaletteProvider>
              <div className="flex h-screen flex-col overflow-y-auto md:flex-row md:overflow-hidden">
                <Sidebar appName={config.appName} />
                <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
              </div>
            </CommandPaletteProvider>
          </ShortcutsHelpProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
