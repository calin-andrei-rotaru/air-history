import Link from "next/link";
import { PageHeading } from "./portal-shell";
export default function NotFound() {
  return <><PageHeading title="Pagina nu a fost găsită" /><main className="portal-main" id="continut"><section className="panel prose"><h2>Nu există o pagină la această adresă</h2><p>Poți continua din catalogul stațiilor sau de pe harta Iașului.</p><div className="action-row"><Link className="button" href="/">Înapoi la hartă</Link><Link href="/statii/">Vezi stațiile</Link></div></section></main></>;
}
