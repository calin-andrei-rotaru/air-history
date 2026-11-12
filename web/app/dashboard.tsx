"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { dateLabel, heatScale, number, pollutantLabel, referenceFor, shortWeekdays, summarize, timeLabel, trendPaths, weekdays, type Cell, type Day, type Snapshot } from "../lib/air";
import { themeKey, type Theme } from "../lib/theme";

function Icon({ name, size = 20 }: { name: "sun" | "moon" | "screen" | "wind" | "arrow" | "download" | "pin" | "info"; size?: number }) {
  const paths = {
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
    moon: <path d="M20.8 13a8.5 8.5 0 0 1-9.8-9.8A8.8 8.8 0 1 0 20.8 13Z" />,
    screen: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4" /></>,
    wind: <><path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a2 2 0 1 1-2 2M3 16h7a3 3 0 1 1-3 3" /></>,
    arrow: <path d="m9 5 7 7-7 7" />,
    download: <><path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" /></>,
    pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-11v1" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function ThemePicker() {
  const [theme, setTheme] = useState<Theme>("system");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(themeKey);
      if (saved === "dark" || saved === "light") setTheme(saved);
    } catch { /* The system theme still works without storage. */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => { document.documentElement.dataset.theme = theme === "system" ? (media.matches ? "dark" : "light") : theme; };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [theme, ready]);
  function choose(value: Theme) {
    setTheme(value);
    try { localStorage.setItem(themeKey, value); } catch { /* Keep the choice for this page session. */ }
  }
  return <div className="theme-picker" role="group" aria-label="Tema interfeței">
    {([{ value: "light", icon: "sun", label: "Temă luminoasă" }, { value: "dark", icon: "moon", label: "Temă întunecată" }, { value: "system", icon: "screen", label: "Tema sistemului" }] as const).map(item =>
      <button key={item.value} aria-label={item.label} title={item.label} aria-pressed={theme === item.value} onClick={() => choose(item.value)}><Icon name={item.icon} size={17} /></button>)}
  </div>;
}

function Explanation({ children }: { children: React.ReactNode }) {
  return <details className="explanation"><summary><Icon name="info" size={14} />Ce înseamnă?</summary><p>{children}</p></details>;
}

function Trend({ days, pollutant }: { days: Day[]; pollutant: string }) {
  const [index, setIndex] = useState(days.length - 1);
  const [showReference, setShowReference] = useState(true);
  const gradient = useId().replace(/:/g, "");
  const width = 920, height = 290, left = 48, right = 20, top = 22, baseline = 244;
  const reference = referenceFor(pollutant);
  const max = Math.max(reference * 1.2, 20, Math.ceil(Math.max(...days.map(d => d.mean ?? 0)) / 10) * 10);
  const min = Math.min(0, Math.floor(Math.min(...days.map(d => d.mean ?? 0)) / 10) * 10);
  const x = (i: number) => left + i / (days.length - 1) * (width - left - right);
  const y = (value: number) => top + (1 - (value - min) / (max - min)) * (baseline - top);
  const paths = trendPaths(days, x, y, baseline);
  const selected = days[index];
  const description = `${dateLabel(selected.date)}: ${selected.mean === null ? "medie neafișată" : `${number(selected.mean)} micrograme pe metru cub`}; ${selected.validCount} din ${selected.expectedCount} ore valide`;
  return <section className="chart-section" aria-labelledby="daily-title">
    <div className="section-heading"><div><h3 id="daily-title">Cum a variat de la o zi la alta?</h3><p>Media zilnică a concentrației de {pollutantLabel(pollutant)}.</p></div><label className="reference-toggle"><input type="checkbox" checked={showReference} onChange={e => setShowReference(e.target.checked)} /><span className="reference-dash" />Reper OMS (24 h)</label></div>
    <div className="trend">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Evoluția mediilor zilnice de ${pollutantLabel(pollutant)}. Întreruperile indică zile fără suficiente date. Folosește selectorul de sub grafic pentru valorile exacte.`}>
        <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--accent)" stopOpacity=".2" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3, 4].map(i => <g key={i}><line className="gridline" x1={left} x2={width-right} y1={y(min+i*(max-min)/4)} y2={y(min+i*(max-min)/4)} /><text className="axis" x={left-12} y={y(min+i*(max-min)/4)+4} textAnchor="end">{number(min+i*(max-min)/4, 0)}</text></g>)}
        {days.map((d, i) => d.mean === null && <rect key={d.date} className="gap-marker" x={x(i)-6} width="12" y={top} height={baseline-top}><title>{dateLabel(d.date)}: {d.validCount} din {d.expectedCount} ore valide; medie neafișată.</title></rect>)}
        <path d={paths.area} fill={`url(#${gradient})`} className="trend-area" />
        {showReference && <g className="reference-line"><line x1={left} x2={width-right} y1={y(reference)} y2={y(reference)} /><text x={width-right} y={y(reference)-8} textAnchor="end">OMS: {reference} µg/m³</text></g>}
        <path d={paths.line} className="trend-line" pathLength="1" />
        <line className="selected-line" x1={x(index)} x2={x(index)} y1={top} y2={baseline} />
        {days.map((d, i) => d.mean !== null && <circle key={d.date} cx={x(i)} cy={y(d.mean)} r={i === index ? 6 : 3} className={`trend-dot ${i === index ? "active" : ""}`} />)}
        {[0, 7, 14, 21, days.length-1].map(i => <text key={i} className="axis" x={x(i)} y={height-15} textAnchor={i === days.length-1 ? "end" : i === 0 ? "start" : "middle"}>{dateLabel(days[i].date, true)}</text>)}
        {days.map((d, i) => <rect key={d.date} className="chart-hit" x={x(i)-(width-left-right)/(days.length-1)/2} y={top} width={(width-left-right)/(days.length-1)} height={baseline-top} onPointerEnter={() => setIndex(i)} onClick={() => setIndex(i)}><title>{dateLabel(d.date)}: {number(d.mean)} µg/m³</title></rect>)}
      </svg>
    </div>
    <div className="day-inspector">
      <button className="icon-button previous" aria-label="Ziua precedentă" disabled={index === 0} onClick={() => setIndex(i => i-1)}><Icon name="arrow" size={16} /></button>
      <div className="day-readout" role="status"><strong>{dateLabel(selected.date)}</strong><span>{selected.mean === null ? "Date insuficiente pentru media zilei" : <><b>{number(selected.mean)} µg/m³</b>{showReference && <span className={selected.mean > reference ? "above-reference" : "below-reference"}>{selected.mean > reference ? "Peste reperul OMS" : "La sau sub reperul OMS"}</span>}</>}<small>{selected.validCount}/{selected.expectedCount} ore valide</small></span></div>
      <button className="icon-button" aria-label="Ziua următoare" disabled={index === days.length-1} onClick={() => setIndex(i => i+1)}><Icon name="arrow" size={16} /></button>
    </div>
    <label className="day-slider"><span>Alege ziua <small>Glisează sau folosește săgețile tastaturii</small></span><input aria-label="Ziua inspectată în grafic" aria-valuetext={description} type="range" min="0" max={days.length-1} step="1" value={index} onChange={e => setIndex(Number(e.target.value))} /></label>
    <p className="chart-note">Linia se întrerupe când sunt valide mai puțin de 75% dintre orele zilei. Reperul OMS este explicat <a href="#reper-oms">în ghidul de mai jos</a>.</p>
  </section>;
}

function Heatmap({ cells, scale }: { cells: Cell[]; scale: number }) {
  const [preview, setPreview] = useState<Cell | null>(null);
  const [active, setActive] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  function navigate(event: KeyboardEvent<HTMLButtonElement>, cell: Cell) {
    const moves: Record<string, number> = { ArrowLeft: cell.weekday*24+Math.max(0,cell.hour-1), ArrowRight: cell.weekday*24+Math.min(23,cell.hour+1), ArrowUp: Math.max(0,cell.weekday-1)*24+cell.hour, ArrowDown: Math.min(6,cell.weekday+1)*24+cell.hour, Home: cell.weekday*24, End: cell.weekday*24+23 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = moves[event.key];
    setActive(next);
    grid.current?.querySelector<HTMLButtonElement>(`[data-cell="${next}"]`)?.focus();
  }
  return <section className="heat-section" aria-labelledby="heat-title">
    <div className="section-heading"><div><h3 id="heat-title">La ce ore s-au adunat mai multe particule?</h3><p>Fiecare pătrat este media aceleiași ore, în aceeași zi a săptămânii.</p></div><span className="time-chip">Ora României</span></div>
    <div className="heat-scroll" tabIndex={0} role="region" aria-label="Hartă orară cu derulare orizontală pe ecrane mici"><div className="heat-grid" ref={grid} role="group" aria-label="Concentrații pe zile și ore. Navighează între celule cu săgețile tastaturii.">
      <span />{Array.from({length:24},(_,h) => <span className="hour-label" key={h}>{h%3===0 ? `${String(h).padStart(2,"0")}` : ""}</span>)}
      {weekdays.map((day,w) => <div className="heat-row" key={day}><span className="weekday-label">{shortWeekdays[w]}</span>{cells.filter(c => c.weekday === w).map(cell => <button key={cell.hour} data-cell={w*24+cell.hour} tabIndex={active === w*24+cell.hour ? 0 : -1} className={`heat-cell ${cell.mean === null ? "missing" : ""} ${preview === cell ? "selected" : ""}`} style={{"--intensity": cell.mean === null ? 0 : Math.max(0,Math.min(1,cell.mean/scale))} as CSSProperties} onPointerEnter={() => setPreview(cell)} onFocus={() => {setActive(w*24+cell.hour);setPreview(cell);}} onClick={() => {setActive(w*24+cell.hour);setPreview(cell);}} onKeyDown={e => navigate(e,cell)} aria-label={`${day}, ora ${String(cell.hour).padStart(2,"0")}: ${cell.mean === null ? "fără date valide" : `${number(cell.mean)} micrograme pe metru cub`}; ${cell.validCount} din ${cell.expectedCount} măsurători valide`} />)}</div>)}
    </div></div>
    <div className="heat-footer"><div className="heat-legend"><span>0</span><i /><span>{number(scale,0)} µg/m³</span><b className="missing-swatch" /><span>Fără date</span></div><span className="scroll-hint">Pe mobil, glisează pentru toate orele</span></div>
    <div className="cell-detail" role="status">{preview ? <><strong>{weekdays[preview.weekday]}, ora {String(preview.hour).padStart(2,"0")}:00</strong><span>{number(preview.mean)} µg/m³</span><small>{preview.validCount} din {preview.expectedCount} măsurători valide ({number(preview.coverage*100)}%)</small></> : <><Icon name="info" size={18} /><p>Atinge un pătrat pentru concentrație și numărul de măsurători. Cu tastatura, folosește Tab, apoi săgețile.</p></>}</div>
    <p className="chart-note">Mai intens înseamnă o concentrație mai mare. Scara rămâne aceeași între stații pentru același poluant; culorile nu reprezintă un indice AQI.</p>
  </section>;
}

function Guide() {
  return <section className="guide" id="ghid-indicatori" aria-labelledby="guide-title"><div className="guide-intro"><span className="section-kicker">Ghid de citire</span><h2 id="guide-title">Cifre cu sens,<br />nu doar cifre.</h2><p>Ce măsurăm, cum calculăm și unde merită să privești mai atent.</p></div><div className="guide-content">
    <details open><summary>Ce sunt PM10 și PM2,5?</summary><div className="guide-answer"><p>PM înseamnă particule în suspensie: particule solide și picături foarte mici aflate în aer. Numărul se referă la diametrul lor, nu la un scor.</p><div className="particle-comparison" aria-label="Comparație schematică a diametrelor de 10 și 2,5 micrometri"><div><i className="particle-large" /><strong>PM10</strong><span>Până la 10 µm</span></div><div><i className="particle-small" /><strong>PM2,5</strong><span>Până la 2,5 µm</span></div><p>PM2,5 reprezintă particulele fine din categoria PM10. Diametrele desenate sunt în raport de 4 la 1.</p></div><p>µm (micrometrul) descrie dimensiunea particulelor; µg/m³ descrie concentrația lor în aer. Sunt unități diferite.</p><a href="https://www.who.int/news-room/feature-stories/detail/what-are-the-who-air-quality-guidelines">Explicațiile Organizației Mondiale a Sănătății</a></div></details>
    <details open><summary>Cum citesc valorile în µg/m³?</summary><div className="guide-answer"><p>µg/m³ înseamnă <strong>micrograme de particule într-un metru cub de aer</strong>. Un microgram este a milioana parte dintr-un gram. De exemplu, 20 µg/m³ descrie o concentrație de 20 de micrograme în acel volum de aer.</p><p>Media perioadei rezumă toate orele valide din cele 30 de zile. Maximul zilnic este cea mai mare medie a unei zile cu suficiente date. Aceste valori sunt concentrații, nu un scor AQI.</p></div></details>
    <details id="reper-oms"><summary>Ce reprezintă linia OMS din grafic?</summary><div className="guide-answer"><p>Ghidul OMS din 2021 indică pentru mediile pe 24 de ore <strong>15 µg/m³ la PM2,5</strong> și <strong>45 µg/m³ la PM10</strong>. Linia punctată oferă context mediilor zilnice; nu o aplicăm mediei de 30 de zile sau celulelor orare.</p><p>Recomandarea OMS se referă la percentila 99 a mediilor zilnice pe un an (aproximativ 3–4 zile peste valoare). Această fereastră de 30 de zile nu permite evaluarea anuală. Graficul folosește zile locale, care pot avea 23 sau 25 de ore la schimbarea orei.</p><a href="https://iris.who.int/bitstream/handle/10665/345334/9789240034433-eng.pdf">Consultă ghidul OMS 2021, tabelul 0.1</a></div></details>
    <details><summary>Ce arată acoperirea datelor?</summary><div className="guide-answer"><p>Acoperirea este proporția orelor cu măsurători valide din totalul orelor așteptate. <strong>100% înseamnă date complete, nu aer fără poluare.</strong> Pentru o zi obișnuită așteptăm 24 de ore; în ziua de 25 octombrie 2026 așteptăm 25.</p><p>Publicăm media unei zile numai dacă sunt valide cel puțin 75% dintre ore. Orele lipsă sau invalide nu sunt înlocuite cu zero. În harta orară, arătăm și câte măsurători intră în fiecare pătrat.</p></div></details>
    <details><summary>De ce nu este afișat un indice AQI?</summary><div className="guide-answer"><p>Aici explorăm istoricul a doi poluanți, PM10 și PM2,5. Indicele european AQI se bazează pe concentrații orare pentru până la cinci poluanți și are propria metodologie. O medie de 30 de zile nu se transformă direct într-un asemenea indice.</p><a href="https://airindex.eea.europa.eu/AQI/">Vezi indicele european și metodologia EEA</a></div></details>
  </div></section>;
}

export default function Dashboard({ snapshot }: { snapshot: Snapshot }) {
  const [stationId, setStationId] = useState(snapshot.stations[0].id);
  const [pollutant, setPollutant] = useState("PM10");
  const series = snapshot.series.find(s => s.stationId === stationId && s.pollutant === pollutant)!;
  const station = snapshot.stations.find(s => s.id === stationId)!;
  const stats = summarize(series);
  const label = pollutantLabel(pollutant);
  const end = series.daily.at(-1)!.date;
  const viewKey = `${stationId}-${pollutant}`;
  function changeStation(id: string) {
    setStationId(id);
    if (!snapshot.series.some(s => s.stationId === id && s.pollutant === pollutant)) setPollutant("PM10");
  }
  const provisional = snapshot.source.dataset.startsWith("E2a");
  return <>
    <a className="skip" href="#explorator">Sari la date</a>
    <header className="masthead"><a className="brand" href="/" aria-label="Aer Iași, pagina principală"><span className="brand-mark"><Icon name="wind" size={25} /></span><span>Aer Iași<small>Istoricul calității aerului</small></span></a><nav aria-label="Navigare principală"><a href="#explorator">Explorează datele</a><a href="#ghid-indicatori">Înțelege indicatorii</a></nav><ThemePicker /></header>
    <main>
      <section className="intro"><div className="intro-main"><div className="location"><Icon name="pin" size={15} />Iași, România<span className="archive-tag">Arhivă · {snapshot.window.days} de zile</span></div><h1>Aerul Iașului,<br />mai ușor de înțeles.</h1><p>O lună de măsurători reale. Descoperă cum au variat particulele din aer, de la o stație la alta și de la o oră la alta.</p><a className="guide-link" href="#ghid-indicatori"><Icon name="info" size={17} />Nu știi ce înseamnă PM10? Începe de aici.</a></div><div className="window-panel"><svg className="air-rings" viewBox="0 0 240 100" fill="none" aria-hidden="true"><path d="M-20 80C40-35 100 140 260 15M-20 58C40-57 100 118 260-7M-20 102C40-13 100 162 260 37" /></svg><span>Perioada analizată</span><strong>{dateLabel(snapshot.window.start,true)}<span>—</span>{dateLabel(end,true)}</strong><p>{snapshot.window.start.slice(0,4)} · ora locală a României</p><div className="archive-notice"><Icon name="info" size={16} /><span>Date istorice, nu măsurători în timp real.</span></div></div></section>
      <div className="data-provenance"><span className="provenance-dot" /><p>Măsurători raportate de România către <a href={snapshot.source.url}>Agenția Europeană de Mediu</a></p><span className="provisional-tag">{provisional ? "Date provizorii" : "Date verificate"}</span></div>
      <div className="explorer" id="explorator">
        <aside className="controls"><div className="controls-title"><Icon name="pin" size={18} /><h2>Alege ce explorezi</h2></div><div className="station-control"><label htmlFor="station">Stația de măsurare</label><select id="station" value={stationId} onChange={e => changeStation(e.target.value)}>{snapshot.stations.map(s => <option key={s.id} value={s.id}>{s.name} · {s.id}</option>)}</select><span className="field-note">{snapshot.stations.length} stații disponibile în Iași</span></div><fieldset><legend>Tipul de particule</legend><div className="pollutants">{["PM10","PM2.5"].map(p => <button key={p} aria-pressed={pollutant === p} disabled={!snapshot.series.some(s => s.stationId === stationId && s.pollutant === p)} onClick={() => setPollutant(p)}>{pollutantLabel(p)}</button>)}</div><p className="particle-note">{pollutant === "PM10" ? "Particule cu diametrul de până la 10 micrometri." : "Particule fine cu diametrul de până la 2,5 micrometri."}</p></fieldset>{!snapshot.series.some(s => s.stationId === stationId && s.pollutant === "PM2.5") && <p className="availability-note"><Icon name="info" size={16} />PM2,5 nu este disponibil la {station.name} în perioada selectată.</p>}<div className="station-meta"><span>Stația selectată</span><strong>{station.name}<small>{station.id}</small></strong><p>{number(station.latitude,4)}° N / {number(station.longitude,4)}° E</p><span>Sfârșitul ultimului interval valid</span><p>{timeLabel(series.latestMeasurement)}<br />Ora României</p></div><a className="sidebar-guide" href="#ghid-indicatori"><Icon name="info" size={17} />Cum citesc aceste date?</a></aside>
        <div className="results" key={viewKey}>
          <div className="results-heading"><div><span>Concentrația de particule</span><h2>{label}<small>la stația {station.name}</small></h2></div><span className="unit-chip">µg/m³<a href="#ghid-indicatori" aria-label="Ce înseamnă micrograme pe metru cub?">?</a></span></div>
          <p className="sr-only" role="status">Se afișează {label} la stația {station.name}.</p>
          <div className="metrics"><div className="metric primary-metric"><span>Media celor {snapshot.window.days} de zile</span><strong>{number(stats.average)}<small>µg/m³</small></strong><p>Calculată din {number(stats.valid,0)} de ore valide</p><Explanation>Media tuturor concentrațiilor orare valide din perioadă. Orele lipsă nu sunt considerate zero. Aceasta este o concentrație de particule, nu un scor AQI.</Explanation></div><div className="metric"><span>Cea mai mare medie zilnică</span><strong>{number(stats.peak?.mean ?? null)}<small>µg/m³</small></strong><p>{stats.peak ? dateLabel(stats.peak.date) : "Nicio zi cu suficiente date"}</p><Explanation>Cea mai mare medie calculată pentru o zi cu cel puțin 75% ore valide. Nu este cea mai mare citire dintr-o singură oră.</Explanation></div><div className="metric coverage-metric"><div><span>Acoperirea datelor</span><strong>{number(stats.coverage*100)}<small>%</small></strong><p>{number(stats.valid,0)} din {number(stats.expected,0)} ore</p></div><svg className="coverage-ring" viewBox="0 0 60 60" aria-hidden="true"><circle className="ring-track" cx="30" cy="30" r="25" /><circle className="ring-value" cx="30" cy="30" r="25" pathLength="1" style={{"--coverage":stats.coverage} as CSSProperties} /></svg><Explanation>Procentul orelor cu date valide. 100% înseamnă măsurători complete, nu aer fără poluare. Ziua schimbării orei are 25 de ore în această perioadă.</Explanation></div></div>
          {stats.gaps > 0 && <div className="gap-notice"><Icon name="info" size={19} /><p><strong>{stats.gaps} zile fără suficiente date.</strong> Le păstrăm ca întreruperi în grafic. Valorile lipsă nu sunt înlocuite cu zero.</p></div>}
          <Trend days={series.daily} pollutant={pollutant} />
          <Heatmap cells={series.heatmap} scale={heatScale(snapshot,pollutant)} />
          <details className="data-details"><summary>Vezi toate valorile zilnice și acoperirea</summary><div className="data-table-scroll" tabIndex={0} role="region" aria-label="Tabel cu valorile zilnice"><table><caption>{station.name} · {label} · medii zilnice</caption><thead><tr><th scope="col">Data</th><th scope="col">Media (µg/m³)</th><th scope="col">Ore valide / așteptate</th><th scope="col">Acoperire</th></tr></thead><tbody>{series.daily.map(d => <tr key={d.date}><th scope="row">{dateLabel(d.date,true)}</th><td>{d.mean === null ? "Date insuficiente" : number(d.mean)}</td><td>{d.validCount} / {d.expectedCount}</td><td>{number(d.coverage*100)}%</td></tr>)}</tbody></table></div></details>
        </div>
      </div>
      <Guide />
      <section className="method"><div><span className="section-kicker">Date deschise, calcule transparente</span><h2>Vezi și ce se află<br />în spatele graficelor.</h2></div><div><p>Măsurătorile provin de la Agenția Europeană de Mediu și sunt raportate de România. {provisional ? "Datele sunt provizorii și pot fi revizuite." : "Setul selectat conține date verificate."} Publicăm doar valorile disponibile, fără să completăm orele lipsă.</p><p>Fiecare medie vine cu numărul de măsurători folosite. Astfel, poți deosebi o concentrație scăzută de o zi în care nu s-a măsurat suficient.</p><div className="method-actions"><a className="download-link" href="/data/snapshot.json" download><Icon name="download" size={17} />Descarcă datele (JSON)</a><a href="https://github.com/smasher421/air-history">Codul proiectului pe GitHub</a></div></div></section>
    </main>
    <footer><div className="footer-brand"><Icon name="wind" size={23} /><strong>Aer Iași</strong><span>Mai mult context pentru aerul orașului.</span></div><div className="footer-details"><p><a href={snapshot.source.url}>© Agenția Europeană de Mediu</a> · <a href={snapshot.source.licenseUrl}>Licență CC BY 4.0</a><br />Măsurători raportate de România. Agregare și prezentare: Aer Iași.<br />Proiect independent, fără afiliere instituțională.</p><p>Versiune generată: {timeLabel(snapshot.generatedAt)}<br />Ultimul interval inclus: {timeLabel(snapshot.latestMeasurement)}<br />Toate orele sunt afișate în fusul Europe/Bucharest.</p></div></footer>
  </>;
}
