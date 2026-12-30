import type { Metadata } from "next";
import "./globals.css";
import { StudyPreferencesProvider } from "@/state/study-preferences";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Minna Master — Học tiếng Nhật cá nhân",
  description:
    "Không gian học tiếng Nhật cá nhân theo giáo trình Minna no Nihongo, kết hợp FSRS, luyện gõ Kana, 160 Kanji và bài tập tương tác.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Noto+Sans+JP:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <StudyPreferencesProvider>
          <AppShell>{children}</AppShell>
        </StudyPreferencesProvider>
      </body>
    </html>
  );
}
