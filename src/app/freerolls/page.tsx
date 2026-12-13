import Link from "next/link";
import { freerolls } from "@/lib/freeroll-data";
import { FreerollForm } from "@/components/freeroll-filters";
import { availableSlots, countryNames, filterFreerolls, freerollEnded, listedStates, parseFreerollFilters, rankedGuides, searchState } from "@/lib/freerolls";
import { pageMeta, SITE_URL } from "@/lib/site";
import { serializeJsonLd } from "@/lib/guide-utils";
import { FreerollCard } from "@/components/freeroll-card";
import { FreerollMarketGuide } from "@/components/freeroll-market-guide";
import { FreerollQuestions } from "@/components/freeroll-questions";
import { Breadcrumbs } from "@/components/guide-ui";
export const revalidate=900;
type Props={searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({searchParams}:Props){const q=await searchParams;return pageMeta("Poker freerolls: US & UK entry guide","Compare US live free poker by state and UK online freeroll conditions. Filter published starts, check prizes and eligibility, then follow official rules.","/freerolls",Object.keys(parseFreerollFilters(q)).length>0);}
export default async function Freerolls({searchParams}:Props){
 const filters = parseFreerollFilters(await searchParams);
 const now = new Date();
 const all = filterFreerolls(freerolls, {}, now);
 const countries = Object.entries(countryNames).filter(([code]) =>
   all.some(f => f.market.countries.includes(code))).map(([code,name]) => ({code,name}));
 const state = searchState(filters);
 const items = rankedGuides(filterFreerolls(all, filters, now), now, state);
 const archived = freerolls.filter(f => freerollEnded(f, now));
 const active = Object.keys(filters).length > 0;
 const params = new URLSearchParams(filters);
 params.delete("when");
 const alternatives = filters.when ? filterFreerolls(all, {...filters, when: undefined}, now) : [];
 const count = items.reduce((n, f) => n + availableSlots(f, filters.when, now, state).length, 0);
 const period = filters.when === "today" ? "today" : "in the next 7 days";
 const summary = [
   filters.q && `“${filters.q}”`, countries.find(c => c.code === filters.country)?.name,
   filters.state, filters.mode, filters.entry && "no deposit", filters.when && period
 ].filter(Boolean).join(" · ");
 return <main id="main" className="container page directory">
   <Breadcrumbs items={[{label:"Freerolls"}]}/>
   <header className="fr-heading">
     <h1>Poker freerolls</h1>
     <p className="lead">Compare US live games by state and online offers by country. Check tickets, spending rules and prizes before you play.</p>
   </header>
   <FreerollForm key={JSON.stringify(filters)} filters={filters} countries={countries} states={listedStates(all, now)}/>
   <section id="results" aria-label="Freeroll guides" tabIndex={-1}>
     <div className="guide-tally">
       <div><h2>{items.length} {items.length === 1 ? "guide" : "guides"}{summary && <span> · {summary}</span>}</h2>
         <p>{count ? `${count} published start${count === 1 ? "" : "s"}` : "No verified starts"} {period} · venue local time</p>
       </div>
       {active ? <a href="#filters">Edit filters ↑</a> : count > 0 && <Link href="/freerolls?when=week#results">View starts ↗</Link>}
     </div>
     {filters.entry && <p className="notice">A no-deposit route can still require a ticket, qualifying play or a venue purchase. Check the latest rules in each guide.</p>}
     {items.length ? <div className="fr-grid">{items.map(f =>
       <FreerollCard key={f.id} item={f} now={now} when={filters.when} state={state}/>
     )}</div> : <div className="empty-state">
       <h2>No verified matches for these filters</h2>
       <p>{filters.when
         ? "We only show dated starts checked within 48 hours. Check official calendars for changes or recurring games."
         : "Try another format or a wider area. Coverage is limited to programs with published eligibility."}</p>
       {alternatives.length > 0 ? <Link className="button" href={`/freerolls${params.size ? "?" + params : ""}#results`}>
         Remove date filter · {alternatives.length} {alternatives.length === 1 ? "guide" : "guides"}
       </Link> : filters.country === "US" && filters.mode === "online" ?
         <Link className="button" href="/freerolls?country=US&mode=live#results">Explore US live games</Link>
         : <Link className="button" href="/freerolls">Clear filters</Link>}
     </div>}
   </section>
   <p className="fr-coverage">Dated starts are checked within 48 hours. Recurring programs without confirmed dates stay in the directory. Always confirm eligibility and seat availability with the organizer.</p>
   {!active && <>
     <div className="fr-market-guides"><FreerollMarketGuide country="US"/><FreerollMarketGuide country="GB"/></div>
     {archived.length > 0 && <section className="guide-archive">
       <h2>Past freerolls</h2><p>These offers have ended. Entry rules and prizes are for reference only.</p>
       {archived.map(f => <Link key={f.id} href={`/freerolls/${f.slug}`}>{f.title} ↗</Link>)}
     </section>}
   </>}
   <FreerollQuestions />
 <script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeJsonLd({"@context":"https://schema.org","@type":"CollectionPage",name:"Poker freerolls & entry requirements",url:SITE_URL+"/freerolls",mainEntity:{"@type":"ItemList",itemListElement:items.map((f,i)=>({"@type":"ListItem",position:i+1,name:f.title,url:SITE_URL+"/freerolls/"+f.slug}))}})}}/>
 </main>;
}
