"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, ThemePicker } from "./analysis-components";

import { navigation } from "../lib/navigation";

export function PortalHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return <>
    <a className="skip" href="#continut">Sari la conținut</a>
    <header className="portal-header"><div className="portal-width header-inner">
      <Link className="brand" href="/" aria-label="Aer Iași, acasă"><span className="brand-mark"><Icon name="wind" size={28} /></span><span>Aer Iași<small>Istoricul calității aerului</small></span></Link>
      <form className="station-search" action="/statii/" role="search"><label className="sr-only" htmlFor="station-search">Caută o stație după nume sau cod</label><input id="station-search" name="q" type="search" placeholder="Caută stația: IS-1, RO0083A…" /><button type="submit">Caută</button></form>
      <ThemePicker />
    </div></header>
    <div className="nav-band"><div className="portal-width"><button className="menu-toggle" aria-expanded={open} aria-controls="portal-nav" onClick={() => setOpen(!open)}>Meniu <span aria-hidden="true">{open ? "−" : "+"}</span></button><nav id="portal-nav" className={open ? "portal-nav is-open" : "portal-nav"} aria-label="Navigare principală">{navigation.map(([url,label]) => <Link key={url} href={url} aria-current={(url === "/" ? path === "/" : path.startsWith(url.slice(0,-1))) ? "page" : undefined} onClick={() => setOpen(false)}>{label}</Link>)}<span className="nav-independent">Proiect independent</span></nav></div></div>
  </>;
}

export function PageHeading({ title, parent }: { title: string; parent?: { href: string; label: string } }) {
  return <div className="page-band"><div className="portal-width page-band-inner"><h1>{title}</h1><nav aria-label="Fir de navigare"><Link href="/">Acasă</Link>{parent && <><span aria-hidden="true">/</span><Link href={parent.href}>{parent.label}</Link></>}{title !== "Acasă" && <><span aria-hidden="true">/</span><span aria-current="page">{title}</span></>}</nav></div></div>;
}
