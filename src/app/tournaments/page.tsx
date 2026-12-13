import { festivals, destinations } from "@/lib/guide-data";
import Link from "next/link";
import { filterFestivals, parseFestivalFilters } from "@/lib/guide-utils";
import { pageMeta } from "@/lib/site";
import { FilterForm } from "@/components/filters";
import { FestivalGrid } from "@/components/guide-ui";
import { TourPicker } from "@/components/tour-picker";
import { tourFamilies, tourFamily, matchesTourFamily } from "@/lib/tour-catalog";
type Props = { searchParams: Promise<Record<string,string|string[]|undefined>> };
export const revalidate = 3600;
export async function generateMetadata({searchParams}:Props) { const p=await searchParams; return pageMeta("Live poker tournament calendar","Find major live poker tournaments by date, country, tour and buy-in. Compare WSOP, WPT and other festival guides, with official schedules and travel details.","/tournaments",Object.keys(parseFestivalFilters(p)).length > 0); }
export default async function Tournaments({searchParams}:Props) {
  const filters = parseFestivalFilters(await searchParams);
  const applied = Object.entries(filters).filter(([key]) => key !== "brand");
  const result=filterFestivals(festivals,filters,Object.fromEntries(destinations.map(d=>[d.id,`${d.city} ${d.country}`])));
  const countries=[...new Map(destinations.map(d=>[d.countrySlug,d.country])).entries()].sort((a,b)=>a[1].localeCompare(b[1]));
  const allEvents=festivals.flatMap(f=>f.tournaments);
  const base=filterFestivals(festivals,{...filters,brand:undefined,tour:undefined},Object.fromEntries(destinations.map(d=>[d.id,`${d.city} ${d.country}`])));
  const counts=Object.fromEntries(tourFamilies.map(t=>[t.id,base.filter(f=>matchesTourFamily(f,t.id)).length]));
  const selected=tourFamily(filters.brand);
  return <main id="main" className="container page calendar"><div className="page-heading"><p className="eyebrow">MAJOR FESTIVALS AROUND THE WORLD</p><h1>Live poker tournament calendar.</h1><p>Compare festival dates, venues and selected buy-ins. All dates are local to the venue.</p></div>
  <TourPicker filters={filters} counts={counts}/>
  <details className="calendar-filters" id="filters" key={JSON.stringify(filters)}>
    <summary>Search, dates, location &amp; buy-ins {applied.length > 0 && `(${applied.length})`}</summary>
    <FilterForm key={JSON.stringify(filters)} filters={filters} countries={countries} cities={destinations.map(d=>[d.id,d.city] as [string,string]).sort((a,b)=>a[1].localeCompare(b[1]))} tours={[...new Set(festivals.map(f=>f.tour))].sort()} games={[...new Set(allEvents.map(t=>t.game))].sort()} currencies={[...new Set(allEvents.flatMap(t=>t.buyIn?[t.buyIn.currency]:[]))].sort()}/>
  </details>
  <nav className="quick-periods" aria-label="Festival status">
    <Link href="/tournaments" aria-current={!filters.status && !filters.brand && !applied.length ? "page" : undefined}>Current & upcoming</Link>
    <Link href="/tournaments?status=ongoing" aria-current={filters.status==="ongoing" ? "page" : undefined}>Happening now</Link>
    <Link href="/tournaments?status=ended" aria-current={filters.status==="ended" ? "page" : undefined}>Past editions</Link>
  </nav>
  {filters.from && filters.to && filters.from>filters.to && <p className="notice">The end date is before the start date. Choose a wider date range.</p>}
  {filters.status==="ended"&&<p className="notice archive-notice">Past editions are kept for reference. Their buy-ins, entry rules and festival-specific offers are historical; follow the organizer for current events.</p>}
  <div id="results" tabIndex={-1}>
    {applied.length > 0 && <div className="filter-summary">{applied.map(([key,value]) => <span key={key}>{key} · {value}</span>)}<Link href="/tournaments">Reset filters</Link></div>}
    <div className="results-heading"><p><strong>{result.length}</strong> festival{result.length===1?"":"s"} found</p><span>{filters.status==="ended"?"Most recent first":"By start date"} · venue local time</span></div>{selected&&!result.length&&<p className="notice">No {selected.label} festivals are listed for this selection. This does not mean the tour has no events. Check its official calendar above, or broaden your filters.</p>}<FestivalGrid items={result}/></div></main>;
}
