import type { Metadata } from "next";
import { Crown, Monitor, Settings2 } from "lucide-react";
import Link from "next/link";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/playfair-display";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Le Grand Jury du Canapé", template: "%s · Le Grand Jury du Canapé" },
  description: "Le jeu de pronostics en famille pour la soirée Miss France 2027.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <header className="site-header">
          <div className="frame header-inner">
            <Link href="/" className="brand">
              <span className="brand-icon"><Crown size={21} /></span>
              <span>Le Grand Jury <strong>du Canapé</strong></span>
            </Link>
            <nav aria-label="Navigation principale">
              <Link href="/" className="nav-play">Jouer</Link>
              <Link href="/ecran"><Monitor size={17} /> <span>Grand écran</span></Link>
              <Link href="/admin" aria-label="Administration" title="Administration"><Settings2 size={18} /></Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="site-footer frame">
          <span><Crown size={16} /> Le Grand Jury du Canapé</span>
          <span>Jeu familial indépendant de l’organisation Miss France.</span>
        </footer>
      </body>
    </html>
  );
}
