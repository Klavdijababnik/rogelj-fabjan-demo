import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import { BASE_PATH, ELEVENLABS_AGENT_ID } from "@/lib/config";
import { VoiceScript } from "@/components/VoiceScript";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
  display: "swap",
});

const sans = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Dermatološka ambulanta Rogelj Fabjan",
    template: "%s | Dermatološka ambulanta Rogelj Fabjan",
  },
  description: "Demonstracija glasovnega naročanja. Vsi podatki so izmišljeni.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sl" className={`${display.variable} ${sans.variable}`}>
      <body>
        <a className="skip" href="#vsebina">
          Preskoči na vsebino
        </a>
        <div className="banner">
          <strong>DEMO</strong>
          Vsi podatki so izmišljeni. Na tej strani ni pravih pacientov.
        </div>
        <header className="site-header">
          <a className="brand" href={`${BASE_PATH}/`}>
            <svg className="seal" viewBox="0 0 42 42" aria-hidden="true">
              <rect x="1.5" y="1.5" width="39" height="39" rx="12" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M21 12v18M12 21h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span>
              <span className="brand-kicker">Dermatološka ambulanta</span>
              <span className="brand-name">Rogelj Fabjan</span>
            </span>
          </a>
          <nav>
            <a href={`${BASE_PATH}/#urnik`}>Urnik</a>
            <a href={`${BASE_PATH}/#rezervacije`}>Rezervacije</a>
            <a href={`${BASE_PATH}/api/`}>Podatki</a>
          </nav>
        </header>
        <div id="vsebina">{children}</div>
        <footer className="site-footer">
          <div className="wrap">
            <p>
              Dermatološka ambulanta Rogelj Fabjan je izmišljena. Podatki na tej strani niso resnični
              in niso zdravstveni nasvet. Ne vnašajte osebnih podatkov, ki jih ne želite pokazati v tej
              predstavitvi.
            </p>
            <p>
              <a href={`${BASE_PATH}/api/`}>Statični podatki urnika</a>
            </p>
          </div>
        </footer>
        <div
          dangerouslySetInnerHTML={{
            __html: `<elevenlabs-convai agent-id="${ELEVENLABS_AGENT_ID}"></elevenlabs-convai><script src="https://unpkg.com/@elevenlabs/convai-widget-embed" async type="text/javascript"></script>`,
          }}
        />
        <VoiceScript />
      </body>
    </html>
  );
}
