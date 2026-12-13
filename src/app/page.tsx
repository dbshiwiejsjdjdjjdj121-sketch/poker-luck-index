import Link from "next/link";
import { freerolls } from "@/lib/freeroll-data";
import { availableSlots, filterFreerolls, rankedGuides } from "@/lib/freerolls";
import { FreerollMarketGuide } from "@/components/freeroll-market-guide";
import { tourFamilies } from "@/lib/tour-catalog";
import { tourGuideHref } from "@/lib/tour-guide-data";
import { festivals } from "@/lib/guide-data";
import { pageMeta } from "@/lib/site";
import { formatDate, statusOf } from "@/lib/guide-utils";
import { FestivalGrid, SectionTitle } from "@/components/guide-ui";
export const revalidate = 900;
export const metadata = pageMeta("Free poker tournaments & freeroll guides", "Find free poker tournaments in the US and compare UK freeroll programs. Check local venues, entry costs, eligibility, prizes and official sources.", "/");
export default function Home() {
 const now = new Date();
 const listed=filterFreerolls(freerolls,{},now);
 const dated = listed.reduce((n,f) => n + availableSlots(f,"week",now).length, 0);
 const picks = rankedGuides(listed, now).filter(f => !dated || availableSlots(f,"week",now).length).slice(0,3);
 const upcoming=festivals.filter(f=>["upcoming","ongoing"].includes(statusOf(f))).sort((a,b)=>a.startDate.localeCompare(b.startDate));
 return <main id="main"><section className="hero container fr-hero"><div className="hero-copy"><p className="eyebrow">THE INDEPENDENT POKER GUIDE</p><h1>Free poker tournaments.<br/><em>Find your game.</em></h1>
 <p className="hero-description">Compare US live games and UK online freerolls by eligibility, cost and prize.</p>
 <form action="/freerolls#results" className="hero-search">
   <label><span>SEARCH BY STATE OR BRAND</span><input type="search" name="q" aria-label="Search freeroll guides" placeholder="Michigan, GGPoker…"/></label>
   <button className="button" type="submit">Find guides ↗</button>
 </form>
 <div className="fr-quick-links">
   <Link href="#united-states">US by state ↓</Link><Link href="#united-kingdom">UK programs ↓</Link>
   <Link href="/freerolls?entry=no-deposit#results">No-deposit routes ↗</Link>
   <Link href="/freerolls?mode=online#results">Online ↗</Link>
 </div>
 <p className="fr-hero-note"><Link className="text-link" href="/freerolls">All {listed.length} guides ↗</Link> · {dated > 0
   ? <Link href="/freerolls?when=week#results">{dated} published starts in the next 7 days ↗</Link>
   : "No verified starts in the next 7 days"}</p></div><aside className="fr-hero-panel">
   <p className="eyebrow">FREEROLL DIRECTORY</p>
   <h2>{dated ? "Upcoming starts" : "Explore programs"}</h2>
   <ul>{picks.map(f=>{
     const next = availableSlots(f,"week",now)[0];
     return <li key={f.id}><Link href={`/freerolls/${f.slug}${next?"#schedule":""}`}>
       <span>{next ? `${formatDate(next.date)} · ${next.time ? next.time+" local" : "Time to be confirmed"}` : f.market.label}</span>
       <strong>{next ? next.label : f.title} ↗</strong>
       {next && <small>{f.brand} · {f.market.label}</small>}
     </Link></li>;
   })}</ul>
   <Link className="text-link" href="/freerolls">Compare all entry conditions ↗</Link></aside></section>
 <section className="container section fr-first-section"><FreerollMarketGuide country="US" cards/><FreerollMarketGuide country="GB" cards/><p className="fr-coverage">Looking outside the US or UK? <Link className="text-link" href="/freerolls">Explore all listed markets, including France ↗</Link></p></section>
 <section className="fr-live-section"><div className="container section"><SectionTitle number="01" eyebrow="LIVE TOURNAMENTS & TRAVEL" title="Live poker tournaments & travel"><Link className="text-link" href="/tournaments">Live tournament calendar ↗</Link></SectionTitle><p className="fr-section-intro">Find WSOP Circuit stops, WPT festivals and other major live poker tournaments. Compare dates and selected buy-ins, then plan hotels and transport with our destination guides.</p><div className="fr-tour-links">{tourFamilies.filter(t=>t.featured).map(t=><Link key={t.id} href={tourGuideHref(t.id)||`/tournaments?brand=${t.id}`}>{t.label} ↗</Link>)}</div><FestivalGrid items={upcoming.slice(0,3)}/><div className="fr-live-actions"><Link className="button button-outline" href="/tournaments">Search {upcoming.length} ongoing & upcoming festivals ↗</Link><Link className="text-link" href="/destinations">Explore destinations ↗</Link></div></div></section>
 <section className="container section fr-explainer"><div><p className="eyebrow">SOURCES YOU CAN CHECK</p><h2>What is a poker freeroll?</h2><p>A poker freeroll is a tournament with no entry buy-in. Some still require a ticket, a funded account or other qualifications. Our guides explain the entry route and link to the organizer’s rules.</p><Link href="/about" className="text-link">How we verify information ↗</Link></div><div><p className="eyebrow">CLEAR ABOUT AVAILABILITY</p><h2>Find a tournament you can enter.</h2><p>Start with your country and entry conditions. Check the reward and any published start date, then follow the official link to confirm availability. Recurring programs stay separate from confirmed dated starts.</p><Link href="/freerolls" className="text-link">Find a guide for your market ↗</Link></div></section></main>;
}
