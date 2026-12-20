import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "./components/auth-provider";
import AppShell from "./components/app-shell";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Ration Mitra | रेशन मित्र",
  description: "AI-assisted ration application review workspace",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="mr">
      <body>
        <AuthProvider>
          <Suspense
            fallback={
              <div className="auth-loading">
                <div className="loading-spinner" />
                <p>Loading Ration Mitra...</p>
              </div>
            }
          >
            <AppShell>{children}</AppShell>
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}