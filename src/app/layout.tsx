import type { Metadata } from "next";
import "./globals.css";
import { CleoProvider } from "@/components/CleoContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Cleo — Student Productivity & Project Planner",
  description: "Linear-inspired planner for tasks, time-blocking, and CS projects.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body>
        <CleoProvider>
          <AppShell>{children}</AppShell>
        </CleoProvider>
      </body>
    </html>
  );
}
