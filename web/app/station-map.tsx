"use client";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { number } from "../lib/air";
import { concentrationColor, stateLabel, type MapReading } from "../lib/map-data";

type Props = { readings: MapReading[]; selected: string; onSelect: (id:string)=>void; scale:{min:number;max:number} };
export default function StationMap({readings,selected,onSelect,scale}:Props) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const library = useRef<typeof Leaflet | null>(null);
  const markers = useRef<Leaflet.LayerGroup | null>(null);
  const stationMarkers = useRef(new Map<string,Leaflet.Marker>());
  const tiles = useRef<Leaflet.TileLayer | null>(null);
  const [ready,setReady] = useState(false);
  const [error,setError] = useState("");
  const [baseMap,setBaseMap] = useState(true);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const initialReadings = useRef(readings);
  function reset() {
    const bounds = readings.filter(r=>r.hasCoordinates).map(r=>[r.station.latitude,r.station.longitude] as [number,number]);
    if (bounds.length) map.current?.fitBounds(bounds,{padding:[48,48],maxZoom:14,animate:false});
    else map.current?.setView([47.156,27.59],13,{animate:false});
  }
  useEffect(()=>{
    let disposed=false;
    let observer: ResizeObserver | undefined;
    import("leaflet").then(L=>{
      if(disposed || !container.current) return;
      library.current=L;
      const instance=L.map(container.current,{zoomControl:false,scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false}).setView([47.156,27.59],13);
      map.current=instance;
      instance.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
      const layer=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
      layer.on("tileerror",()=>{if(!disposed)setError("tiles");});
      tiles.current=layer;
      layer.addTo(instance);
      markers.current=L.layerGroup().addTo(instance);
      const bounds=initialReadings.current.filter(r=>r.hasCoordinates).map(r=>[r.station.latitude,r.station.longitude] as [number,number]);
      if(bounds.length) instance.fitBounds(bounds,{padding:[48,48],maxZoom:14,animate:false});
      observer=new ResizeObserver(()=>instance.invalidateSize({animate:false}));
      observer.observe(container.current);
      setReady(true);
    }).catch(()=>{if(!disposed)setError("module");});
    return ()=>{disposed=true;observer?.disconnect();map.current?.remove();map.current=null;markers.current=null;tiles.current=null;};
  },[]);
  useEffect(()=>{
    if(!ready || !library.current || !markers.current) return;
    const L=library.current;
    markers.current.clearLayers();
    stationMarkers.current.clear();
    readings.filter(r=>r.hasCoordinates).forEach(reading=>{
      const {station,day,state}=reading;
      const content=document.createElement("span");
      content.className=`map-pin pin-${state}${selected===station.id ? " pin-selected" : ""}`;
      const dot=document.createElement("i");
      if(day?.mean!==null && day?.mean!==undefined) dot.style.backgroundColor=concentrationColor(day.mean,scale);
      const name=document.createElement("b");name.textContent=station.name;
      content.append(dot,name);
      const label=`${station.name}: ${day?.mean===null || day?.mean===undefined ? stateLabel[state] : `${number(day.mean)} micrograme pe metru cub`}. Deschide detaliile stației.`;
      const marker=L.marker([station.latitude,station.longitude],{icon:L.divIcon({html:content,className:"station-marker",iconSize:[76,48],iconAnchor:[38,24]}),title:label,alt:label,keyboard:true,zIndexOffset:selected===station.id?1000:0});
      marker.on("click",()=>onSelectRef.current(station.id));
      marker.addTo(markers.current!);
      stationMarkers.current.set(station.id,marker);
      const element=marker.getElement();
      element?.setAttribute("aria-pressed",String(selected===station.id));
      element?.setAttribute("aria-label",label);
      element?.addEventListener("keydown",event=>{if(event.key===" "){event.preventDefault();onSelectRef.current(station.id);}});
    });
  },[readings,scale,ready]);
  useEffect(()=>{
    // Update selection in place: replacing marker DOM would lose keyboard focus.
    stationMarkers.current.forEach((marker,id)=>{
      marker.getElement()?.setAttribute("aria-pressed",String(id===selected));
      marker.getElement()?.querySelector(".map-pin")?.classList.toggle("pin-selected",id===selected);
      marker.setZIndexOffset(id===selected?1000:0);
    });
  },[selected,readings,ready]);
  useEffect(()=>{
    if(!ready || !map.current || !tiles.current) return;
    if(baseMap) tiles.current.addTo(map.current); else tiles.current.remove();
  },[baseMap,ready]);
  useEffect(()=>{
    const station=readings.find(r=>r.station.id===selected && r.hasCoordinates)?.station;
    if(ready && station) map.current?.panTo([station.latitude,station.longitude],{animate:false});
  },[selected,ready]); // Reading changes update markers; they must not reset the user's zoom/pan.
  return <div className="map-frame"><div className="map-toolbar" role="group" aria-label="Controalele hărții"><button className="button secondary" disabled={!ready} aria-label="Mărește harta" onClick={()=>map.current?.zoomIn()}>+</button><button className="button secondary" disabled={!ready} aria-label="Micșorează harta" onClick={()=>map.current?.zoomOut()}>−</button><button className="button secondary" disabled={!ready} onClick={reset}>Zona Iași</button><label><input type="checkbox" checked={baseMap} onChange={e=>setBaseMap(e.target.checked)} />Fond de hartă</label></div><div className="station-map" ref={container} role="region" aria-label="Harta stațiilor din Iași. Folosește săgețile pentru deplasare și plus sau minus pentru zoom." />{!ready && !error && <p className="map-message" role="status">Se încarcă harta. Poți folosi lista stațiilor de mai jos.</p>}{error && <p className="map-message" role="status">{error==="module" ? "Harta nu s-a putut încărca." : "Unele imagini ale hărții nu s-au putut încărca."} Lista, filtrele și istoricul rămân disponibile.</p>}{!baseMap && <p className="map-message">Fondul geografic este ascuns. Markerii păstrează coordonatele reale.</p>}</div>;
}
