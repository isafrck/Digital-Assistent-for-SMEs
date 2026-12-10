import type { ReactNode } from "react";
import "./globals.css";

export const metadata = { title: "isa · Your dental team assistant" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Isa design guide fonts: Nunito (titles), Inter (body), Fraunces italic (brand line) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@1,9..144,500,100&family=Inter:wght@400;500;600&family=Nunito:wght@700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
