import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Campus Market",
  description: "A student marketplace prototype."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
