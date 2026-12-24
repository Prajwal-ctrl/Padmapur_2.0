import type { Metadata } from "next";
import "./globals.css";
import "./journey.css";
import "./collection.css";

export const metadata: Metadata = {
  title: "Padmapur Kumbha Jal — The Journey of a Sacred Drop",
  description:
    "Padmapur Kumbha Jal — Explore the Heritage, Royal Heritage and Modern Heirloom keepsake designs for Nashik Simhastha 2027 and enquire about gifting.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
