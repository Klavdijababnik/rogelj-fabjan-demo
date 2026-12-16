import type { Metadata } from "next";
import { BASE_PATH } from "@/lib/config";

export const metadata: Metadata = {
  title: "Podatki urnika",
};

export default function DataPage() {
  return (
    <main className="docs wrap">
      <h1>Podatki urnika</h1>
      <p>
        Ta predstavitev je statična stran. Strežniškega vmesnika ni. Urnik se izračuna v brskalniku,
        rezervacije pa ostanejo v lokalnem pomnilniku brskalnika.
      </p>
      <p>
        Za referenco sta na voljo{" "}
        <a href={`${BASE_PATH}/data/doctors.json`}>doctors.json</a> in{" "}
        <a href={`${BASE_PATH}/data/schedule.json`}>schedule.json</a>. V schedule.json so samo vnaprej
        zasedeni termini, ne rezervacije obiskovalcev.
      </p>
      <p>
        <a href={`${BASE_PATH}/`}>Nazaj na urnik</a>
      </p>
    </main>
  );
}
