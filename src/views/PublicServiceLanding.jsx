import React, {useEffect, useRef, useState} from "react";
import "./PublicServiceLanding.css";
import brand from "../assets/sat-public-v7/logo-navbar-v3.png";
import mako from "../assets/sat-public-v7/mako-v3.webp";
import sign from "../assets/sat-public-v7/papan-neon-v3.svg";
import call110 from "../assets/sat-public-v7/layanan-110-ref.webp";

import nightMako from "../assets/sat-public-v7/mako-malam.webp";
import rainMako from "../assets/sat-public-v7/mako-hujan.webp";
import nightRainMako from "../assets/sat-public-v7/mako-malam-hujan.webp";
import {RAIN_PARTICLES} from "./publicRainV7.mjs";
import {getPublicWeather,validRecord,fallbackLight,witaFmt,dateFmt} from "./publicWeatherV7.mjs";

const mapLink="https://www.google.com/maps/search/?api=1&query=Polres+Kolaka+Timur&query_place_id=ChIJvy1Dz3sWmC0RHCfu9I7ketA";
const mapEmbed="https://maps.google.com/maps?q=XV3W%2BQFF%2C%20Rate-Rate%2C%20Tirawuta%2C%20Sulawesi%20Tenggara&z=17&output=embed";
const weatherImages=[["night-clear",nightMako],["day-rain",rainMako],["night-rain",nightRainMako]];
const WEATHER_MODES={
 auto:null,
 "day-clear":{label:"Siang cerah",icon:"☀",light:"day",rain:0,thunder:false,cloudy:false},
 "day-cloud":{label:"Siang berawan",icon:"☁",light:"day",rain:0,thunder:false,cloudy:true},
 "day-rain":{label:"Siang hujan",icon:"☔",light:"day",rain:1.05,thunder:false,cloudy:true},
 "day-storm":{label:"Siang hujan petir",icon:"ϟ",light:"day",rain:1.45,thunder:true,cloudy:true},
 "night-clear":{label:"Malam cerah",icon:"☾",light:"night",rain:0,thunder:false,cloudy:false},
 "night-rain":{label:"Malam hujan",icon:"☔",light:"night",rain:1.05,thunder:false,cloudy:true},
 "night-storm":{label:"Malam hujan petir",icon:"ϟ",light:"night",rain:1.45,thunder:true,cloudy:true}
};
// All effects are CSS, with the exact positions from the approved V7 demo.
function WeatherEffects({rain,thunder,effect}){
 return <div className="v7-effects" data-effect={effect} data-rain={rain>0?"true":"false"} data-thunder={thunder?"true":"false"} aria-hidden="true">
  <div className="v7-rain">{rain>0&&RAIN_PARTICLES.map((drop,i)=><i key={i} data-depth={drop.depth} style={drop.style}/>)}</div>
  <div className="v7-flash"></div>
  <div className="v7-bolt" onAnimationIteration={e=>{if(e.animationName==="v7bolt")e.currentTarget.style.left=(27+Math.random()*46)+"%";}}><div className="v7-branch"></div></div>
 </div>;
}
const newsDate = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' });
function externalUrl(value){try{const url=new URL(value);return url.protocol==='https:'?url:null;}catch{return null;}}
function sourceLabel(item){
 if(item.source_name)return item.source_name;
 const host=externalUrl(item.external_url)?.hostname.replace(/^www\./,'').toLowerCase();
 if(host==='polreskolakatimur.com')return 'Website Resmi Polres Kolaka Timur';
 if(host==='instagram.com')return 'Instagram Polres Kolaka Timur';
 if(host==='facebook.com'||host==='fb.com')return 'Facebook Polres Kolaka Timur';
 if(host?.endsWith('.polri.go.id'))return host;
 return 'Sumber Eksternal';
}
function CmsNews({items}){
 const [selected,setSelected]=useState(null);const dialogRef=useRef(null);const openerRef=useRef(null);
 useEffect(()=>{if(!selected)return;dialogRef.current?.focus();const close=e=>{if(e.key==='Escape')setSelected(null);};window.addEventListener('keydown',close);return()=>{window.removeEventListener('keydown',close);openerRef.current?.focus();};},[selected]);
 return <><div className="sat-cms-news"><div className="sat-row"><div className="sat-heading"><span className="sat-overline">Informasi terkini</span><h2>Berita Polres Kolaka Timur</h2></div></div><div className="sat-news">{items.slice(0,6).map(item=>{const external=item.type==='external',url=external?externalUrl(item.external_url):null;const open=()=>{openerRef.current=document.activeElement;setSelected(item);};return <article className="sat-article" key={item.id}><div className="sat-article-img">{item.image_url?<img src={item.image_url} alt={item.cover_alt||item.title} loading="lazy" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=mako;}}/>:<div className="sat-article-fallback" aria-label="Gambar sampul tidak tersedia">SATRESKRIM</div>}</div><div className="sat-article-main"><span className="sat-source">{sourceLabel(item)}</span><h3>{item.title}</h3><p className="sat-article-excerpt">{item.excerpt}</p><time dateTime={item.published_date}>{newsDate.format(new Date(`${item.published_date}T00:00:00+08:00`))}</time>{external&&url?<a className="sat-link" href={url.href} target="_blank" rel="noopener noreferrer">Baca selengkapnya ↗</a>:external?<span className="sat-link sat-link-muted">Tautan tidak tersedia</span>:<button className="sat-link sat-news-open" type="button" onClick={open}>Baca selengkapnya →</button>}</div></article>})}</div></div>{selected&&<div className="sat-news-modal" role="dialog" aria-modal="true" aria-labelledby="sat-news-title" ref={dialogRef} tabIndex={-1}><div className="sat-news-modal-card"><button className="sat-news-close" type="button" onClick={()=>setSelected(null)} aria-label="Tutup berita">×</button><span className="sat-source">{sourceLabel(selected)}</span><h2 id="sat-news-title">{selected.title}</h2><time dateTime={selected.published_date}>{newsDate.format(new Date(`${selected.published_date}T00:00:00+08:00`))}</time><p className="sat-news-body">{selected.content}</p></div></div>}</>;
}
export default function PublicServiceLanding({onOpenLogin,onLogin,sp2hpUrl="https://www.polri.go.id/layanan/sp2hp",galleryItems=[],newsItems=[],units=[],weatherEndpoint=null}){
 const root=useRef(null),hero=useRef(null);
 const [now,setNow]=useState(()=>new Date());
 const [weather,setWeather]=useState(null);
 const [loadingWeather,setLoadingWeather]=useState(true);
 const [inView,setInView]=useState(true);
 const [isHidden,setIsHidden]=useState(()=>document.hidden);
 const [mapVersion,setMapVersion]=useState(0);
 const [index,setIndex]=useState(0);
 const [paused,setPaused]=useState(false);
 const [weatherMode,setWeatherMode]=useState("auto");
 const [weatherControlOpen,setWeatherControlOpen]=useState(false);
 const gallery=Array.isArray(galleryItems)?galleryItems.filter(x=>x && typeof (x.src||x.image_url)==="string" && (x.src||x.image_url)).map(x=>({...x,src:x.src||x.image_url,alt:x.alt||x.alt_text,caption:x.caption||x.title})):[];
 const news=Array.isArray(newsItems)?newsItems.filter(item=>item?.status==='published'&&item.title&&item.excerpt):[];
 const supportingOrder=['URMIN','URBIN_OPS','URIDENT'];
 const operationalLabels={PIDUM:'UNIT I',TIPIDTER:'UNIT II',TIPIDKOR:'UNIT III',PPA:'UNIT IV'};
 const supporting=(units||[]).filter(x=>x.group_type==="supporting").sort((a,b)=>(supportingOrder.indexOf(a.code)<0?999:supportingOrder.indexOf(a.code))-(supportingOrder.indexOf(b.code)<0?999:supportingOrder.indexOf(b.code))); const operational=(units||[]).filter(x=>x.group_type==="operational");
 const protectLogo={draggable:false,onDragStart:event=>event.preventDefault(),onContextMenu:event=>event.preventDefault(),className:'sat-protected-logo'};
 useEffect(()=>{
  const tick=()=>setNow(new Date());const timer=setInterval(tick,30000);
  const sync=()=>{setIsHidden(document.hidden);if(!document.hidden)tick();};
  document.addEventListener("visibilitychange",sync);
  return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",sync);};
 },[]);
 useEffect(()=>{
  if(!hero.current||!window.IntersectionObserver)return;
  const observer=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{threshold:.02});
  observer.observe(hero.current);return ()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  let active=true,controller=null,inFlight=false,lastRequest=0;
  const load=async()=>{
   if(document.hidden||inFlight)return;
   inFlight=true;lastRequest=Date.now();setLoadingWeather(true);
   const current=new AbortController();controller=current;
   try{const record=await getPublicWeather({endpoint:weatherEndpoint,signal:current.signal});if(active&&!current.signal.aborted)setWeather(record);}
   catch{/* Do not fabricate weather; keep still-valid previous model data. */}
   finally{if(active){setLoadingWeather(false);inFlight=false;}}
  };
  const visible=()=>{if(!document.hidden&&Date.now()-lastRequest>=15*60*1000)load();};
  load();const timer=setInterval(load,15*60*1000);
  document.addEventListener("visibilitychange",visible);
  return ()=>{active=false;controller?.abort();clearInterval(timer);document.removeEventListener("visibilitychange",visible);};
 },[weatherEndpoint]);
 useEffect(()=>{if(paused||gallery.length<2)return;const timer=setInterval(()=>{if(!document.hidden)setIndex(i=>(i+1)%gallery.length);},4500);return ()=>clearInterval(timer);},[paused,gallery.length]);
 const record=validRecord(weather,now.getTime())?weather:null;
 const automaticWeather={light:record?.light==="day"||record?.light==="night"?record.light:fallbackLight(now),rain:record?.rain||0,thunder:record?.thunder||false,cloudy:record?.cloudy||false};
 const effectiveWeather=weatherMode==="auto"?automaticWeather:WEATHER_MODES[weatherMode];
 const {light,rain,thunder,cloudy}=effectiveWeather;
 const visualState={mode:light+(rain>0?"-rain":"-clear"),effect:thunder?(rain>0?"storm":"thunder"):rain>0?"rain":"clear",sky:rain>0?"rain":"clear",density:rain>1.3?"3":rain>.8?"2":"1"};
 const wind=Number(record?.ws)||0;
 const weatherLabel=record?record.source+" · "+record.desc:loadingWeather?"Mengambil prakiraan…":"Cuaca belum tersedia";
 const weatherDetail=record?"Rate-rate, Tirawuta · "+record.desc+(record.t!=null?" · "+record.t+" °C":"")+" · Data model prakiraan, bukan pengamatan langsung.":loadingWeather?"Mencoba BMKG, kemudian Open-Meteo bila tidak tersedia.":"Prakiraan tidak dapat diakses atau data tidak berlaku. Pencahayaan mengikuti WITA.";
 const weatherTime=record?"Berlaku sekitar "+dateFmt.format(new Date(record.time))+" WITA":witaFmt.format(now)+" WITA";
 useEffect(()=>{
  if(weatherMode==="auto"||!thunder||!hero.current)return;
  const effects=hero.current.querySelectorAll(".v7-bolt,.v7-flash");
  effects.forEach(element=>{element.style.animation="none";});
  void hero.current.offsetWidth;
  effects.forEach(element=>{element.style.animation="";});
 },[weatherMode,thunder]);
 function handleClick(event){
  const el=event.target.closest("[data-scroll],[data-action]");
  if(el?.dataset.action==="login"||el?.dataset.action==="spkt-login"){event.preventDefault();const login=onOpenLogin||onLogin;if(typeof login==="function")login(el.dataset.action==="spkt-login"?"spkt":"personnel");return;}
  if(el?.dataset.scroll){event.preventDefault();root.current?.querySelector("#"+el.dataset.scroll)?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});root.current?.querySelector(".sat-menu")?.removeAttribute("open");}
  if(!event.target.closest(".sat-weather"))root.current?.querySelector(".sat-weather")?.removeAttribute("open");
  if(!event.target.closest(".sat-weather-control"))setWeatherControlOpen(false);
 }
 function handleKey(event){if(event.key==="Escape"){for(const x of root.current?.querySelectorAll("details[open]")||[])x.removeAttribute("open");setWeatherControlOpen(false);}}
 const chooseWeatherMode=(nextMode)=>{setWeatherMode(nextMode);setWeatherControlOpen(false);};
 return (
<div className={'sat-public'+(news.length?' has-cms-news':'')} ref={root} onClick={handleClick} onKeyDown={handleKey}>
 <div className="sat-top"><div className="sat-top-in">
 <a className="sat-email" href="mailto:siagareskrimkolakatimur@resersedigital.com">siagareskrimkolakatimur@resersedigital.com</a><a className="sat-address" href={mapLink} target="_blank" rel="noopener noreferrer">Jl. Muh. Nur Latamoro No. 115, Tirawuta, Kolaka Timur</a>
 <a href="tel:110">☎ &nbsp;Hotline 110</a><button data-action="login" type="button">Masuk Portal</button>
 </div></div>
 <header className="sat-nav"><div className="sat-nav-in">
 <a className="sat-brand" href="#beranda" data-scroll="beranda"><img {...protectLogo} src={brand} alt="Logo Satreskrim"/><div><strong>SATRESKRIM</strong><small>POLRES KOLAKA TIMUR</small></div></a>
 <nav className="sat-links" aria-label="Menu utama"><a href="#beranda" data-scroll="beranda">Beranda</a><a href="#galeri" data-scroll="galeri">Galeri</a><a href="#struktur" data-scroll="struktur">Struktur Unit</a><a href="#layanan" data-scroll="layanan">Layanan</a><a href="#berita" data-scroll="berita">Berita</a><a href="#kontak" data-scroll="kontak">Kontak</a></nav>
 <details className="sat-menu"><summary>Menu</summary><div><a href="#beranda" data-scroll="beranda">Beranda</a><a href="#galeri" data-scroll="galeri">Galeri</a><a href="#layanan" data-scroll="layanan">Layanan</a><a href="#berita" data-scroll="berita">Berita</a><a href="#kontak" data-scroll="kontak">Kontak</a></div></details>
 <button className="sat-login" type="button" data-action="login">⇥ &nbsp;Login Personel</button>
 </div></header>
 <section className={"sat-hero"+(weatherMode!=="auto"?" fx-test":"")+(!inView||isHidden?" fx-paused":"")} id="beranda" ref={hero} data-effect={visualState.effect} data-density={visualState.density} style={{"--wind-angle":Math.min(23,9+wind*.35)+"deg","--wind-drift":-Math.min(230,100+wind*3)+"px"}}>
 <div className={"sat-scene"+(cloudy&&!rain&&light==="day"?" weather-cloud":"")} data-light={light} data-sky={visualState.sky}>
  <img className="sat-mako" src={mako} alt="Ilustrasi kompleks Polres Kolaka Timur"/>
  {weatherImages.map(([key,src])=><img key={key} className={"sat-weather-image"+(visualState.mode===key?" is-active":"")} data-mode={key} src={src} alt="" aria-hidden="true" decoding="async"/>)}
  <img className="sat-sign" src={sign} alt="POLRES KOLAKA TIMUR"/>
 </div>
 <WeatherEffects key={visualState.effect} rain={rain} thunder={thunder} effect={visualState.effect}/>
 <div className="sat-hero-shade"></div><div className="sat-hero-fade"></div>
 <details className="sat-weather"><summary>{weatherLabel}</summary><div className="sat-popover"><strong>Prakiraan cuaca · Rate-rate, Tirawuta</strong><p>{weatherDetail}</p><p>{weatherTime}</p><p>Animasi merupakan ilustrasi kondisi prakiraan, bukan deteksi petir saat ini.</p><a href="https://www.bmkg.go.id/cuaca/prakiraan-cuaca/74.11.01.1002" target="_blank" rel="noopener noreferrer">Sumber BMKG ↗</a> · <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo ↗</a></div></details>
 <div className="sat-hero-copy"><span className="sat-kicker">SATRESKRIM</span><h1>Polres Kolaka Timur</h1><p>Informasi Layanan Kepolisian</p><div className="sat-hero-actions"><a className="sat-button" href="#layanan" data-scroll="layanan">Layanan kepolisian ↘</a><button className="sat-button sat-dumas" type="button" data-action="spkt-login">Portal Input Dumas SPKT</button></div></div>
 </section>
 <main className="sat-main">
 <section className="sat-section" id="galeri">
 <div className="sat-row"><div className="sat-heading"><span className="sat-overline">Dokumentasi Satreskrim</span><h2>Galeri kegiatan</h2></div><span className="sat-subtle">{gallery.length ? <span className="sat-gallery-controls"><button type="button" onClick={() => setIndex(i => (i + gallery.length - 1) % gallery.length)} aria-label="Foto sebelumnya">‹</button><button type="button" onClick={() => setPaused(p => !p)}>{paused ? "Putar" : "Jeda"}</button><button type="button" onClick={() => setIndex(i => (i + 1) % gallery.length)} aria-label="Foto berikutnya">›</button></span> : "Foto kegiatan akan ditambahkan"}</span></div>
 {gallery.length ? <div className="sat-gallery">{Array.from({length: Math.min(3, gallery.length)}, (_, i) => gallery[(index + i) % gallery.length]).map((item,i) => <div key={item.src + i} className="sat-gallery-card"><img src={item.src} alt={item.alt || "Dokumentasi kegiatan Satreskrim"} loading="lazy"/>{item.caption && <div className="sat-mask"><strong>{item.caption}</strong></div>}</div>)}</div> : (<div className="sat-gallery"><div className="sat-gallery-card"><img src={mako} alt="Ilustrasi Mako"/><div className="sat-mask"><small>Ilustrasi Mako</small><strong>Polres Kolaka Timur</strong></div></div><div className="sat-gallery-card sat-gallery-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m3 17 5-4 4 3 4-5 5 6"/></svg><span>Dokumentasi kegiatan<br/>Menunggu foto resmi</span></div><div className="sat-gallery-card sat-gallery-placeholder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m3 17 5-4 4 3 4-5 5 6"/></svg><span>Dokumentasi berikutnya<br/>Menunggu foto resmi</span></div></div>)}
 </section>
 <section className="sat-section sat-structure" id="struktur"><div className="sat-row"><div className="sat-heading"><h2>Struktur Organisasi Satreskrim<span className="sat-structure-subtitle">Polres Kolaka Timur</span></h2></div></div><div className="sat-org-root">Kasat Reskrim</div><div className="sat-org-line" aria-hidden="true"></div><div className="sat-org-grid supporting">{supporting.map(unit=><div className="sat-org-card" key={unit.code}><div className="sat-unit-logo">{unit.image_url?<img {...protectLogo} src={unit.image_url} alt={unit.name}/>:<span aria-hidden="true">♜</span>}</div><strong>{unit.name}</strong></div>)}</div><div className="sat-org-group"><h3>Unit operasional</h3><div className="sat-org-grid operational">{operational.map(unit=><div className="sat-org-card" key={unit.code}><div className="sat-unit-logo">{unit.image_url?<img {...protectLogo} src={unit.image_url} alt={unit.name}/>:<span aria-hidden="true">♜</span>}</div><strong>{operationalLabels[unit.code] || unit.name}</strong></div>)}</div></div></section>
 <section className="sat-section" id="layanan">
 <div className="sat-row"><div className="sat-heading"><span className="sat-overline">Akses cepat</span><h2>Layanan kepolisian</h2></div></div>
 <div className="sat-services">
 <a className="sat-service" href="tel:110"><img {...protectLogo} className="sat-110 sat-protected-logo" src={call110} alt="Layanan Polisi 110"/><h3>Call Center Polri</h3><p>Hubungi petugas saat membutuhkan bantuan kepolisian.</p><span className="sat-link">Telepon 110 ↗</span></a>
 <a className="sat-service" href={sp2hpUrl} target="_blank" rel="noopener noreferrer"><span className="sat-service-icon">SP</span><h3>SP2HP Online</h3><p>Akses informasi perkembangan hasil penyidikan.</p><span className="sat-link">Buka SP2HP ↗</span></a>
 <a className="sat-service" href="https://emp.bareskrim.polri.go.id/" target="_blank" rel="noopener noreferrer"><span className="sat-service-icon">e-MP</span><h3>E-Manajemen Penyidikan</h3><p>Portal resmi Bareskrim Polri untuk personel.</p><span className="sat-link">Buka e-MP ↗</span></a>
 </div></section>
 <section className="sat-section" id="berita">
 {news.length>0&&<CmsNews items={news}/>}
 <div className="sat-row"><div className="sat-heading"><span className="sat-overline">Tribrata News · Polda Sultra</span><h2>Berita Polres Kolaka Timur</h2></div><a className="sat-link" href="https://tribratanews.sultra.polri.go.id/?s=Polres+Kolaka+Timur" target="_blank" rel="noopener noreferrer">Semua berita ↗</a></div>
 <div className="sat-news"><a className="sat-article" href="https://tribratanews.sultra.polri.go.id/laporan-pengungkapan-tp-curat-curanmor-oleh-sat-reskrim-polres-kolaka-timur/" target="_blank" rel="noopener noreferrer"><div className="sat-article-img"><img src={mako} alt="Ilustrasi Mako, bukan foto peristiwa" loading="lazy"/><span className="sat-illustration">Ilustrasi Mako</span></div><div className="sat-article-main"><span className="sat-source">TRIBRATA NEWS POLDA SULTRA</span><h3>Satreskrim Polres Kolaka Timur ungkap kasus curanmor</h3><span className="sat-link">Baca selengkapnya ↗</span></div></a><a className="sat-article" href="https://tribratanews.sultra.polri.go.id/polres-kolaka-timur-antisipasi-gangguan-kamtibmas-di-depan-umkm-koltim/" target="_blank" rel="noopener noreferrer"><div className="sat-article-img"><img src={mako} alt="Ilustrasi Mako, bukan foto peristiwa" loading="lazy"/><span className="sat-illustration">Ilustrasi Mako</span></div><div className="sat-article-main"><span className="sat-source">TRIBRATA NEWS POLDA SULTRA</span><h3>Patroli malam antisipasi gangguan kamtibmas di kawasan UMKM Koltim</h3><span className="sat-link">Baca selengkapnya ↗</span></div></a><a className="sat-article" href="https://tribratanews.sultra.polri.go.id/polres-kolaka-timur-amankan-dua-pria-membawa-sajam-di-jalan-poros-koltim-kolaka/" target="_blank" rel="noopener noreferrer"><div className="sat-article-img"><img src={mako} alt="Ilustrasi Mako, bukan foto peristiwa" loading="lazy"/><span className="sat-illustration">Ilustrasi Mako</span></div><div className="sat-article-main"><span className="sat-source">TRIBRATA NEWS POLDA SULTRA</span><h3>Polres Kolaka Timur amankan dua pembawa senjata tajam</h3><span className="sat-link">Baca selengkapnya ↗</span></div></a></div>
 </section></main>
 <footer className="sat-footer" id="kontak"><div className="sat-footer-in sat-contact-grid">
<div className="sat-contact-copy"><span className="sat-overline">Kontak</span><h2>Lokasi Mako</h2><strong>Polres Kolaka Timur</strong><p>Jl. Muh. Nur Latamoro No. 115, Tirawuta, Kabupaten Kolaka Timur, Sulawesi Tenggara</p><a className="sat-map-link" href={mapLink} target="_blank" rel="noopener noreferrer">Petunjuk arah di Google Maps ↗</a><div className="sat-contact-sep"></div><strong>Satreskrim Polres Kolaka Timur</strong><p>Informasi Layanan Kepolisian</p><a href="tel:110">Hotline 110</a></div>
<div className="sat-map-card"><div className="sat-map-frame"><iframe key={mapVersion} title="Peta lokasi Polres Kolaka Timur" src={mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen></iframe><div className="sat-map-tag"><strong>POLRES KOLAKA TIMUR</strong><span>Rate-Rate · Tirawuta</span><a href={mapLink} target="_blank" rel="noopener noreferrer">Lihat lokasi ↗</a></div></div><div className="sat-map-bottom"><span>Peta interaktif · Google Maps</span><a href={mapLink} target="_blank" rel="noopener noreferrer">Buka peta ↗</a></div><p className="sat-map-help">Jika peta tidak tampil, gunakan Buka peta. Memerlukan koneksi internet. <button className="sat-reload-map" type="button" onClick={()=>setMapVersion(v=>v+1)}>Muat ulang</button></p></div></div></footer>
 <div className="sat-weather-control">
  <button className={"sat-weather-trigger"+(weatherMode!=="auto"?" is-manual":"")} type="button" aria-label="Pilih tampilan cuaca" aria-expanded={weatherControlOpen} onClick={()=>setWeatherControlOpen(open=>!open)}><span aria-hidden="true">{weatherMode==="auto"?"◌":WEATHER_MODES[weatherMode].icon}</span><small>{weatherMode==="auto"?"Otomatis":"Simulasi"}</small></button>
  {weatherControlOpen&&<div className="sat-weather-picker" role="dialog" aria-label="Kontrol tampilan cuaca"><div className="sat-weather-picker-head"><div><strong>Kontrol cuaca</strong><span>{weatherMode==="auto"?"Otomatis · prakiraan & WITA":"Simulasi visual · prakiraan tetap diperbarui"}</span></div><button type="button" aria-label="Tutup kontrol cuaca" onClick={()=>setWeatherControlOpen(false)}>×</button></div><div className="sat-weather-options"><button className={weatherMode==="auto"?"is-selected":""} type="button" onClick={()=>chooseWeatherMode("auto")}><i aria-hidden="true">◌</i><span><b>Otomatis</b><small>BMKG / Open-Meteo</small></span></button>{Object.entries(WEATHER_MODES).filter(([key])=>key!=="auto").map(([key,item])=><button key={key} className={weatherMode===key?"is-selected":""} type="button" onClick={()=>chooseWeatherMode(key)}><i aria-hidden="true">{item.icon}</i><span><b>{item.label}</b><small>Simulasi V7</small></span></button>)}</div></div>}
 </div>
</div>
 );
}
