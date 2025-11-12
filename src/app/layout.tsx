import type { Metadata } from 'next'
import Script from 'next/script'
import './globals.css'
import { Providers } from './providers'
import { Toaster } from '@/components/ui/sonner'

export const metadata: Metadata = {
  title: 'MachineHack Enterprise',
  description: 'A comprehensive role-based assessment platform with AI-powered grading',
  // Favicon is automatically detected from src/app/favicon.ico
  // To customize, you can add icons here:
  // icons: {
  //   icon: '/favicon.ico',
  //   apple: '/apple-touch-icon.png',
  // },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                function getCookie(name) {
                  const cookies = document.cookie.split(';');
                  for (let cookie of cookies) {
                    const [cookieName, value] = cookie.trim().split('=');
                    if (cookieName === name) {
                      return decodeURIComponent(value);
                    }
                  }
                  return null;
                }
                
                const theme = getCookie('theme') || 'dark';
                document.documentElement.classList.toggle('dark', theme === 'dark');
              })();
            `,
          }}
        />
        <Providers>
          {children}
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}