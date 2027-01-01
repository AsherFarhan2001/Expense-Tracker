import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import { BRAND } from "@/components/layout/brand";
import { MobileNav } from "@/components/layout/mobile-nav";
import { OpenOnCurrentMonth } from "@/components/layout/open-on-current-month";
import { SiteHeader } from "@/components/layout/site-header";
import { THEME_INIT_SCRIPT } from "@/components/layout/theme-script";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const sans = Instrument_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Expense Tracker",
    template: "%s · Expense Tracker",
  },
  description: "Monthly expenses in QAR and PKR",
  applicationName: "Expense Tracker",
  // Installed on an iPhone home screen: full-screen, with a name that isn't cut off.
  appleWebApp: { capable: true, title: "Expenses" },
  // Stop iOS turning long amounts such as 150,000 into phone-number links.
  formatDetection: { telephone: false },
  // The site has no sign-in, so at least keep it out of search results.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND.lightBackground },
    { media: "(prefers-color-scheme: dark)", color: BRAND.darkBackground },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${mono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the saved theme before first paint (see Next.js "preventing flash before hydration"). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          <SiteHeader />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-32 sm:pt-10 md:pb-16">
            {children}
          </main>
          <MobileNav />
          <OpenOnCurrentMonth />
          <Toaster
            position="bottom-center"
            offset={{ bottom: 88 }}
            mobileOffset={{ bottom: 88 }}
          />
        </TooltipProvider>
      </body>
    </html>
  );
}
