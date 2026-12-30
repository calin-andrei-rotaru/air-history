import Link from "next/link";
import { navigation } from "../lib/navigation";
import { timeLabel, type Snapshot } from "../lib/air";

// Keep the footer server-rendered and source attribution present on every route.
export default function PortalFooter({ snapshot }: { snapshot: Snapshot }) {
  return <footer className="portal-footer"><div className="footer-columns"><div><strong className="footer-wordmark">Aer Iași</strong><p>Mai mult context pentru aerul orașului.<br />Proiect independent, fără afiliere instituțională.</p><a href="https://github.com/calin-andrei-rotaru/air-history">Codul și actualizările pe GitHub</a></div><div><h2>Explorează portalul</h2><ul>{navigation.map(([href,label]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul></div><div><h2>Date deschise</h2><p><a href={snapshot.source.url}>© Agenția Europeană de Mediu</a><br />Măsurători raportate de România.<br />Agregare și prezentare: Aer Iași.<br /><a href={snapshot.source.licenseUrl}>Licență CC BY 4.0</a></p><a href="/data/snapshot.json" download>Descarcă setul de date JSON</a></div></div><div className="footer-bottom"><span>Snapshot generat: {timeLabel(snapshot.generatedAt)}</span><span>Date istorice · Europe/Bucharest</span></div></footer>;
}
