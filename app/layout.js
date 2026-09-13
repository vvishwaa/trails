import './globals.css';

export const metadata = {
  title: 'GTM Dashboard',
  description: 'Unified view across Attio, Pylon, Linear, and Asana',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
