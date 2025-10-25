export const metadata = {
  title: "Faceless YouTube Automation",
  description: "Automate ideas, scripts, TTS, and video assembly"
};

import "./styles.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>Faceless YouTube Automation</h1>
            <p>Create short-form, faceless videos automatically</p>
          </header>
          <main>{children}</main>
          <footer className="footer">Built for Vercel · Next.js App Router</footer>
        </div>
      </body>
    </html>
  );
}
