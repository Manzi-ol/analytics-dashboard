import "./globals.css";

export const metadata = {
  title: "Pulse Analytics",
  description: "Product analytics dashboard with SVG charts and retention cohorts"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}