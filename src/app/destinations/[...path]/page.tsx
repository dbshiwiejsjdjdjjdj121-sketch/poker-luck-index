import Link from "next/link";
import { destinationFestivals } from "@/lib/guide-utils";
import { notFound } from "next/navigation";
import { destinations, festivals } from "@/lib/guide-data";
import { Breadcrumbs, DestinationCard, FestivalGrid, TravelGuide } from "@/components/guide-ui";
import { pageMeta } from "@/lib/site";
type Props={params:Promise<{path:string[]}>};
export const revalidate=3600;
export async function generateMetadata({params}:Props){const path=(await params).path;const d=destinations.find(d=>path.length===1?d.countrySlug===path[0]:d.id===path.join("/"));if(!d)return {};const name=path.length===1?d.country:d.city;return pageMeta(`${name} poker tournaments & travel guide`,`Find major live poker festivals in ${name}, with key buy-ins, venue information and travel essentials.`,"/destinations/"+path.join("/"),path.length===2&&!d.indexable);}
export default async function DestinationPage({params}:Props){const path=(await params).path;if(path.length>2)notFound();const places=destinations.filter(d=>path.length===1?d.countrySlug===path[0]:d.id===path.join("/"));if(!places.length)notFound();const d=places[0],name=path.length===1?d.country:d.city;const items=festivals.filter(f=>places.some(p=>p.id===f.destinationId));
 const {current,archive,other} = destinationFestivals(items);
 return <main id="main" className="container page"><Breadcrumbs items={[{label:"Destinations",href:"/destinations"},...(path.length>1?[{label:d.country,href:"/destinations/"+d.countrySlug}]:[]),{label:name}]}/><div className="page-heading"><p className="eyebrow">{d.region} / DESTINATION GUIDE</p><h1>Poker tournaments in {name}.</h1><p>{path.length===1?`Explore our selected festivals in ${name}. Choose a city for accommodation, transport and official visitor information.`:d.intro}</p></div>
 <nav className="quick-periods" aria-label="Jump to section">
   <a href="#current">Current & upcoming ({current.length})</a>
   <a href="#visit">{path.length===1?"Cities":"Travel guide"}</a>
   {archive.length > 0 && <a href="#past">Past editions ({archive.length})</a>}
 </nav>
 <section id="current" className="destination-section">
   <h2>Current & upcoming festivals</h2>
   {current.length ? <FestivalGrid items={current}/> : <p className="muted">No current or upcoming festivals listed here. <Link href="/tournaments" className="text-link">See all destinations ↗</Link></p>}
 </section>
 <section id="visit" className="destination-section">
   <h2>{path.length===1 ? "Cities" : "Travel guide"}</h2>
   {path.length===1 ? <div className="destination-grid">{places.map(p =>
     <DestinationCard key={p.id} destination={p} count={current.filter(f=>f.destinationId===p.id).length} past={archive.filter(f=>f.destinationId===p.id).length}/>
   )}</div> : <TravelGuide destination={d}/>}
 </section>
 {other.length>0 && <section className="destination-section"><h2>Postponed or cancelled</h2><FestivalGrid items={other}/></section>}
 {archive.length>0 && <section className="destination-section" id="past">
   <h2>Past editions in {name}</h2>
   <p className="notice">Historical records, most recent first. Check current terms before booking.</p>
   <FestivalGrid items={archive}/>
 </section>}
 </main>;}
