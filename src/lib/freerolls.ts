import type { Freeroll, FreerollFilters, FreerollSlot } from "./guide-types";

export function localDay(now: Date, timezone: string) {
  return new Intl.DateTimeFormat("en-CA", {timeZone: timezone, year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
}
export function freerollStale(f: Freeroll, now = new Date()) {
  return now.getTime() - Date.parse(f.checkedAt) > 48 * 3600000;
}
export function freerollEnded(f: Freeroll, now = new Date()) {
  return f.status === "ended" || (f.schedule.endDate !== null && f.schedule.endDate < localDay(now, f.schedule.timezone || "Etc/UTC"));
}
export function availableSlots(f: Freeroll, when = "week", now = new Date(), state?: string): FreerollSlot[] {
  if (f.status !== "published" || freerollEnded(f, now) || freerollStale(f, now)) return [];
  return f.schedule.slots.filter(slot => {
    if (state && (slot.usState ?? (f.market.usStates.length === 1 ? f.market.usStates[0] : undefined)) !== state) return false;
    const today = localDay(now, slot.timezone);
    const end = new Date(today + "T12:00:00Z");
    end.setUTCDate(end.getUTCDate() + (when === "today" ? 0 : 6));
    if (slot.date < today || slot.date > end.toISOString().slice(0,10)) return false;
    // Once a known start passes, don't advertise registration as still available.
    // Unknown times remain date-only listings, never invented midnight sessions.
    if (slot.date === today && slot.time !== null) {
      const time = new Intl.DateTimeFormat("en-GB", {timeZone:slot.timezone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(now);
      return slot.time > time;
    }
    return true;
  }).sort((a,b) => (a.date + (a.time || "99:99")).localeCompare(b.date + (b.time || "99:99")));
}
export function searchState(filters: FreerollFilters) {
  return filters.state || stateCodes.get((filters.q || "").trim().toLowerCase().replace(/\s+/g, " "));
}
export function filterFreerolls(items: Freeroll[], filters: FreerollFilters, now = new Date()) {
  const query = filters.q?.trim().toLowerCase().replace(/\s+/g, " ");
  const state = query && stateCodes.get(query);
  const country = query && countryCodes.get(query);
  if (state && filters.state && state !== filters.state) return [];
  return items.filter(f => {
    if (freerollEnded(f, now) || f.status !== "published") return false;
    if (filters.mode && f.mode !== filters.mode) return false;
    if (filters.country && !f.market.countries.includes(filters.country)) return false;
    if (filters.state && (!f.market.countries.includes("US") || !f.market.usStates.includes(filters.state))) return false;
    if (filters.entry === "no-deposit" && f.entry.deposit !== "not-required") return false;
    // Exact location queries must match eligibility. Short codes like IN and
    // MI would otherwise match unrelated words in the program description.
    if (state) {
      if (!f.market.countries.includes("US") || !f.market.usStates.includes(state)) return false;
    } else if (country) {
      if (!f.market.countries.includes(country)) return false;
    } else if (query && ![f.title,f.brand,f.description,f.market.label].join(" ").toLowerCase().includes(query)) return false;
    if (["today","week"].includes(filters.when || "") && !availableSlots(f, filters.when, now, searchState(filters)).length) return false;
    return true;
  });
}
export const entryLabel = (f: Freeroll) => f.entry.deposit === "not-required" ? "No deposit required" : f.entry.deposit === "required" ? "Deposit condition" : "Other costs / conditions";

const stateNames: Record<string,string> = {
  AL:"Alabama", AK:"Alaska", AZ:"Arizona", AR:"Arkansas", CA:"California", CO:"Colorado",
  CT:"Connecticut", DE:"Delaware", DC:"District of Columbia", FL:"Florida", GA:"Georgia",
  HI:"Hawaii", ID:"Idaho", IL:"Illinois", IN:"Indiana", IA:"Iowa", KS:"Kansas", KY:"Kentucky",
  LA:"Louisiana", ME:"Maine", MD:"Maryland", MA:"Massachusetts", MI:"Michigan", MN:"Minnesota",
  MS:"Mississippi", MO:"Missouri", MT:"Montana", NE:"Nebraska", NV:"Nevada", NH:"New Hampshire",
  NJ:"New Jersey", NM:"New Mexico", NY:"New York", NC:"North Carolina", ND:"North Dakota",
  OH:"Ohio", OK:"Oklahoma", OR:"Oregon", PA:"Pennsylvania", RI:"Rhode Island", SC:"South Carolina",
  SD:"South Dakota", TN:"Tennessee", TX:"Texas", UT:"Utah", VT:"Vermont", VA:"Virginia",
  WA:"Washington", WV:"West Virginia", WI:"Wisconsin", WY:"Wyoming"
};
const stateCodes = new Map(Object.entries(stateNames).flatMap(([code,name]) =>
  [name,code].map(s => [s.toLowerCase(), code] as const)));
export const countryNames: Record<string,string> = {
  US:"United States", GB:"United Kingdom", IE:"Ireland", FR:"France"
};
const countryCodes = new Map(Object.entries(countryNames).flatMap(([code,name]) =>
  [name,code].map(s => [s.toLowerCase(), code] as const)));
countryCodes.set("uk", "GB");
countryCodes.set("usa", "US");

export function rankedGuides(items: Freeroll[], now: Date, state?: string) {
  const ranked = items.map(item => ({
    item, next: availableSlots(item, "week", now, state)[0], stale: freerollStale(item, now),
    priority: item.market.countries.some(c => c === "US" || c === "GB")
  }));
  return ranked.sort((a,b) =>
    Number(!!b.next) - Number(!!a.next) ||
    (a.next && b.next ? a.next.date.localeCompare(b.next.date) : 0) ||
    Number(b.priority) - Number(a.priority) ||
    Number(a.stale) - Number(b.stale) || a.item.title.localeCompare(b.item.title)
  ).map(row => row.item);
}
export function listedStates(items: Freeroll[], now = new Date()) {
  return [...new Set(filterFreerolls(items,{country:"US"},now).flatMap(f=>f.market.usStates))]
    .map(code=>({code,name:stateNames[code] || code})).sort((a,b)=>a.name.localeCompare(b.name));
}
export function featuredFreerolls(items: Freeroll[], country: "US"|"GB", now = new Date()) {
  const priority = country === "US" ? ["straight-flush-minnesota","free-poker-network-live","maverick-poker-league-michigan"] : ["ggpoker-uk-freerolls","redtooth-tavern-uk"];
  const rank=(f:Freeroll)=>{const index=priority.indexOf(f.id);return index<0?priority.length:index;};
  return filterFreerolls(items,{country},now).sort((a,b)=>rank(a)-rank(b)||a.title.localeCompare(b.title)).slice(0,country==="US"?3:2);
}
export function relatedFreerolls(items: Freeroll[], current: Freeroll, now = new Date()) {
  return filterFreerolls(items,{},now).filter(f=>f.id!==current.id && f.market.countries.some(c=>current.market.countries.includes(c)) &&
    (!current.market.countries.includes("US") || f.market.usStates.some(s=>current.market.usStates.includes(s)))).slice(0,3);
}

// Only actual directory filters affect content or indexing. Tracking parameters
// and empty GET-form fields must not turn the full directory into a noindex page.
export function parseFreerollFilters(raw: Record<string, string | string[] | undefined>): FreerollFilters {
  const filters: FreerollFilters = {};
  for (const key of ["q", "mode", "country", "state", "entry", "when"] as const) {
    const value = raw[key];
    if (typeof value === "string" && value.trim()) filters[key] = value.trim();
  }
  if (filters.country) filters.country = filters.country.toUpperCase();
  if (filters.state) filters.state = filters.state.toUpperCase();
  if (filters.country && filters.country !== "US") delete filters.state;
  if (filters.when !== "today" && filters.when !== "week") delete filters.when;
  if (filters.entry !== "no-deposit") delete filters.entry;
  return filters;
}
