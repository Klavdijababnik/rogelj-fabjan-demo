import type { Metadata } from "next";
import { OriginLine } from "@/components/OriginLine";
import {
  confirmationMessage,
  doctorsDocument,
  seededFreeSlots,
  whenLabel,
} from "@/lib/clinic";
import { ELEVENLABS_AGENT_ID, ELEVENLABS_EMBED } from "@/lib/config";

export const metadata: Metadata = {
  title: "API za glasovnega agenta",
};

const bookExample = {
  ok: true,
  message: confirmationMessage(
    "dr. Nika Juriševič",
    "2026-12-17",
    "09:30",
    "Eva Golob",
    "pregled madeža",
  ),
  booking: {
    id: "primer-id",
    doctor_id: "nika-jurisevic",
    doctor_name: "dr. Nika Juriševič",
    date: "2026-12-17",
    time: "09:30",
    patient_name: "Eva Golob",
    reason: "pregled madeža",
    when_label: whenLabel("2026-12-17", "09:30"),
    created_at: "2026-12-16T13:00:00.000Z",
  },
};

const slotsExample = {
  timezone: "Europe/Ljubljana",
  date: "2026-12-17",
  doctor_id: "nika-jurisevic",
  from: "14:00",
  open: true,
  message: null,
  slots: seededFreeSlots("2026-12-17", "nika-jurisevic", "14:00"),
};

export default function ApiPage() {
  return (
    <main className="docs wrap">
      <p className="kicker">ElevenLabs</p>
      <h1>API za glasovnega agenta</h1>
      <p>
        Ti naslovi so namenjeni orodjem, ki jih uporablja Maja. Avtentikacije ni, ker gre za
        predstavitev. Vsi časi so v časovnem pasu Europe/Ljubljana. Datum je YYYY-MM-DD, ura je HH:MM.
      </p>
      <p className="fine">
        Osnovni naslov je <OriginLine />. Temu naslovu dodajte pot, na primer /api/slots.
      </p>

      <section className="endpoint">
        <h2>
          <span className="method get">GET</span> /api/doctors
        </h2>
        <p>Vrne oba zdravnika, ordinacijski čas, proste dneve in zaprte dneve.</p>
        <pre>
          <code>{JSON.stringify(doctorsDocument(), null, 2)}</code>
        </pre>
      </section>

      <section className="endpoint">
        <h2>
          <span className="method get">GET</span> /api/slots
        </h2>
        <p>Vrne samo proste termine. Zasedeni, že rezervirani in minuli termini niso na seznamu.</p>
        <ul>
          <li>date: obvezen, YYYY-MM-DD</li>
          <li>doctor: neobvezen, id ali ime (nika-jurisevic, andrej-zupan)</li>
          <li>from: neobvezen, HH:MM, vrne termine od te ure naprej</li>
        </ul>
        <p>Primer: /api/slots?date=2026-12-17&amp;doctor=nika-jurisevic&amp;from=14:00</p>
        <p className="fine">
          Spodnji primer je stanje brez novih rezervacij. Že minuli termini v odgovoru pravega
          klica niso vključeni.
        </p>
        <pre>
          <code>{JSON.stringify(slotsExample, null, 2)}</code>
        </pre>
      </section>

      <section className="endpoint">
        <h2>
          <span className="method post">POST</span> /api/book
        </h2>
        <p>Potrdi prost termin. Polje phone je dovoljeno in se ne shrani.</p>
        <pre>
          <code>
            {JSON.stringify(
              {
                doctor_id: "nika-jurisevic",
                date: "2026-12-17",
                time: "09:30",
                patient_name: "Eva Golob",
                reason: "pregled madeža",
              },
              null,
              2,
            )}
          </code>
        </pre>
        <p>Uspešen odgovor. Identifikator v primeru je samo oblika, pravi klic vrne svoj id:</p>
        <pre>
          <code>{JSON.stringify(bookExample, null, 2)}</code>
        </pre>
        <p>Če je termin zaseden, je odgovor 409:</p>
        <pre>
          <code>
            {JSON.stringify(
              { ok: false, error: "slot_taken", message: "Ta termin je že zaseden." },
              null,
              2,
            )}
          </code>
        </pre>
      </section>

      <section className="endpoint">
        <h2>
          <span className="method post">POST</span> /api/reset
        </h2>
        <p>
          Izbriše rezervacije iz predstavitve. Vnaprej zasedeni termini ostanejo. Rezervacije iz
          prejšnjih dni se ob novem dnevu po ljubljanskem času izbrišejo same.
        </p>
        <pre>
          <code>
            {JSON.stringify(
              {
                ok: true,
                removed: 1,
                message:
                  "Rezervacije v predstavitvi so izbrisane. Vnaprej zasedeni termini ostanejo.",
              },
              null,
              2,
            )}
          </code>
        </pre>
      </section>

      <section className="endpoint">
        <h2>
          <span className="method get">GET</span> /api/bookings
        </h2>
        <p>Zadnje rezervacije v predstavitvi. Telefonskih številk ni.</p>
      </section>

      <section className="endpoint">
        <h2>
          <span className="method get">GET</span> /api/schedule
        </h2>
        <p>Tedenski pogled za to stran. Neobvezen parameter start je datum znotraj tedna.</p>
      </section>

      <section className="endpoint">
        <h2>Vdelava Maje</h2>
        <p>
          Agent id je {ELEVENLABS_AGENT_ID}. Na strani je vdelan ta odlomek:
        </p>
        <pre>
          <code>{ELEVENLABS_EMBED}</code>
        </pre>
      </section>
    </main>
  );
}
