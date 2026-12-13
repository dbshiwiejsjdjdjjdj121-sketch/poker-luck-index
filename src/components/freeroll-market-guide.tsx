import Link from "next/link";
import { freerolls } from "@/lib/freeroll-data";
import { filterFreerolls, featuredFreerolls, listedStates } from "@/lib/freerolls";
import { FreerollCard } from "./freeroll-card";

export function FreerollMarketGuide({country, cards=false}:{country:"US"|"GB";cards?:boolean}) {
 const items=filterFreerolls(freerolls,{country});
 const featured=featuredFreerolls(freerolls,country);
 const us=country==="US";
 const online=items.filter(f=>f.mode==="online").length;
 return <section id={us?"united-states":"united-kingdom"} className="fr-market">
  <div className="fr-market-heading"><div><p className="eyebrow">{us?"UNITED STATES":"UNITED KINGDOM"}</p><h2>{us?"Find free live poker by state":"Compare UK poker freeroll conditions"}</h2></div><Link className="text-link" href={`/freerolls?country=${country}`}>Compare {items.length} {us?"US":"UK"} guides ↗</Link></div>
  <p>{us ? (online === 0 ? "Our US coverage is live only. Check the venue and any spending rules." : "Check venue and account eligibility for your state.") : "Check account and ticket rules. Some offers exclude Northern Ireland."}</p>
  {us ? <details className="state-list">
    <summary>Browse {listedStates(freerolls).length} US states</summary>
    <div className="fr-quick-links">{listedStates(freerolls).map(s=><Link key={s.code} href={`/freerolls?country=US&state=${s.code}#results`}>{s.name} ↗</Link>)}</div>
  </details> : <div className="fr-quick-links">
    <Link href="/freerolls?country=GB&entry=no-deposit#results">No-deposit entry routes ↗</Link>
    <Link href="/freerolls?country=GB&mode=online#results">Online programs ↗</Link>
  </div>}
  {cards?<div className="fr-grid">{featured.map(f=><FreerollCard key={f.id} item={f}/>)}</div>:<ul className="fr-market-comparison">{featured.map(f=><li key={f.id}><Link href={`/freerolls/${f.slug}`}>{f.title} ↗</Link><p>{f.entry.costNote}</p><small>Reward: {f.reward.label}</small></li>)}</ul>}
 </section>;
}
