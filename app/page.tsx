import { ClinicDemo } from "@/components/ClinicDemo";
import { weekSchedule } from "@/lib/store";
import type { WeekPayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initial: WeekPayload | null = null;
  try {
    initial = await weekSchedule(null);
  } catch {
    initial = null;
  }

  return (
    <main>
      <section className="hero wrap">
        <div>
          <p className="kicker">Glasovno naročanje</p>
          <h1>Dermatološka ambulanta Rogelj Fabjan</h1>
          <p className="lead">
            Preizkusite Majo, glasovno asistentko, ki v brskalniku preveri urnik in potrdi prost termin.
          </p>
          <p className="hero-note">Urnik vključuje dr. Niko Juriševič in dr. Andreja Zupana.</p>
        </div>
        <aside className="card voice-card">
          <h2>Pogovor z Majo</h2>
          <p>
            Pritisnite gumb v spodnjem kotu. Povejte Maji dan, uro in zdravnika. Maja preveri proste
            termine in potrditev zapiše na ta urnik.
          </p>
          <ol>
            <li>Povejte dan, uro in zdravnika.</li>
            <li>Maja preveri, kateri termini so prosti.</li>
            <li>Potrditev se izpiše med rezervacijami.</li>
          </ol>
        </aside>
      </section>

      <section className="doctors wrap" id="zdravnika">
        <h2>Kdo ordinira</h2>
        <p>
          V tej predstavitvi ordinirata dermatologinja dr. Nika Juriševič in dermatolog dr. Andrej
          Zupan, od ponedeljka do petka, od 08:00 do 16:00. Zadnji termin se začne ob 15:30.
        </p>
        <div className="doctor-grid">
          <article className="doctor-card">
            <div className="avatar nika" aria-hidden="true">NJ</div>
            <div>
              <h3>dr. Nika Juriševič</h3>
              <p className="role">Specialistka dermatovenerologije</p>
              <p>Pregledi kože in madežev.</p>
              <p className="hours">Ponedeljek do petek, od 08:00 do 16:00.</p>
            </div>
          </article>
          <article className="doctor-card">
            <div className="avatar andrej" aria-hidden="true">AZ</div>
            <div>
              <h3>dr. Andrej Zupan</h3>
              <p className="role">Specialist dermatovenerologije</p>
              <p>Akne, luskavica in kontrolni pregledi.</p>
              <p className="hours">Ponedeljek do petek, od 08:00 do 16:00.</p>
            </div>
          </article>
        </div>
      </section>

      <ClinicDemo initial={initial} />
    </main>
  );
}
