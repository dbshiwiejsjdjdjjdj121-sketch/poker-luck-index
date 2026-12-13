import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Freeroll,Source } from "../src/lib/guide-types";
import { validateFreerolls } from "../src/lib/validate-guide";
import { parseFreerollFilters,filterFreerolls,availableSlots,freerollStale,freerollEnded,listedStates,featuredFreerolls,relatedFreerolls } from "../src/lib/freerolls";
import { stageFreerolls } from "../src/lib/stage-freerolls";
const items=JSON.parse(readFileSync("data/freerolls.json","utf8")) as Freeroll[];
const sources=JSON.parse(readFileSync("data/sources.json","utf8")) as Source[];
const now=new Date("2026-09-16T10:00:00Z");
const fixture=()=>({...structuredClone(items[0]),checkedAt:"2026-09-16T03:00:00Z"});
test("source-backed freeroll catalog is valid; paid and unknown eligibility never match no-deposit",()=>{
 assert.deepEqual(validateFreerolls(items,sources,new Date()),[]);
 const free=fixture(),paid={...fixture(),id:"paid",entry:{...fixture().entry,deposit:"required" as const}},unknown={...fixture(),id:"unknown",entry:{...fixture().entry,deposit:"unknown" as const}};
 assert.deepEqual(filterFreerolls([free,paid,unknown],{entry:"no-deposit"},now).map(f=>f.id),[free.id]);
 const georgia={...fixture(),id:"georgia",mode:"live" as const,market:{label:"Georgia",countries:["US"],usStates:["GA"],note:"Local venues"}};
 const minnesota={...structuredClone(georgia),id:"minnesota",market:{...georgia.market,usStates:["MN"]}};
 const uk={...fixture(),id:"uk",mode:"online" as const,market:{label:"UK",countries:["GB"],usStates:[],note:"Eligible accounts"}};
 assert.deepEqual(filterFreerolls([georgia,minnesota,uk],{country:"US",state:"GA",mode:"live"},now).map(f=>f.id),["georgia"]);
 assert.equal(filterFreerolls([georgia,minnesota,uk],{country:"US",mode:"online"},now).length,0);
 assert.equal(filterFreerolls([georgia,minnesota,uk],{state:"CA"},now).length,0);
});
test("market discovery follows live coverage and excludes wrong-country, paused and ended guides",()=>{
 const mn={...fixture(),id:"straight-flush-minnesota",market:{label:"Minnesota",countries:["US"],usStates:["MN"],note:"Local"}};
 const nj={...structuredClone(mn),id:"nj",market:{...mn.market,usStates:["NJ","MN"]}};
 const ended={...structuredClone(mn),id:"ended",status:"ended" as const,market:{...mn.market,usStates:["CA"]}};
 const paused={...structuredClone(mn),id:"paused",status:"paused" as const,market:{...mn.market,usStates:["GA"]}};
 const uk={...fixture(),id:"ggpoker-uk-freerolls",market:{label:"UK",countries:["GB"],usStates:[],note:"UK accounts"}};
 const catalog=[uk,mn,nj,ended,paused];
 assert.deepEqual(listedStates(catalog,now),[{code:"MN",name:"Minnesota"},{code:"NJ",name:"New Jersey"}]);
 assert.deepEqual(featuredFreerolls(catalog,"GB",now).map(f=>f.id),[uk.id]);
 assert.ok(featuredFreerolls(catalog,"US",now).every(f=>f.market.countries.includes("US")&&f.status==="published"));
 assert.deepEqual(relatedFreerolls(catalog,mn,now).map(f=>f.id),[nj.id]);
});
test("local date windows cross months and daylight saving; unknown time remains date-only",()=>{
 const f=fixture();f.checkedAt="2026-10-31T10:00:00Z";
 f.schedule.slots=[{id:"dst",label:"Future start",date:"2026-11-01",time:"03:00",timezone:"America/New_York",sourceId:f.sourceIds[0]},{id:"unknown",label:"Date only",date:"2026-10-31",time:null,timezone:"America/New_York",sourceId:f.sourceIds[0]}];
 assert.equal(availableSlots(f,"week",new Date("2026-11-01T03:30:00Z")).length,2); // Still Oct 31 at venue.
 assert.deepEqual(availableSlots(f,"today",new Date("2026-11-01T03:30:00Z")).map(s=>s.id),["unknown"]);
 assert.equal(availableSlots(f,"today",new Date("2026-11-01T07:30:00Z"))[0]?.id,"dst");
 assert.equal(availableSlots(f,"today",new Date("2026-11-01T08:01:00Z")).length,0);
});
test("stale, paused and ended programs cannot claim dated availability; unannounced times are not generated",()=>{
 const f=fixture();f.schedule.slots=[{id:"start",label:"start",date:"2026-09-16",time:"20:00",timezone:"Etc/UTC",sourceId:f.sourceIds[0]}];
 assert.equal(availableSlots(f,"today",now).length,1);
 const old={...f,checkedAt:"2026-09-13T00:00:00Z"};assert.ok(freerollStale(old,now));assert.equal(availableSlots(old,"today",now).length,0);
 assert.equal(availableSlots({...f,status:"paused"},"today",now).length,0);
 assert.ok(freerollEnded({...f,schedule:{...f.schedule,endDate:"2026-09-15",timezone:"Etc/UTC"}},now));
 assert.equal(filterFreerolls([{...f,status:"ended"}],{},now).length,0);
 assert.equal(availableSlots(fixture(),"today",now).length,0);
});
test("invalid dates, duplicated identities, guessed fees and unverified official links are rejected",()=>{
 const f=fixture();assert.equal(validateFreerolls([f,{...f,id:"duplicate",slug:"duplicate"}],sources,now).length>0,true);
 const bad=fixture();bad.entry.buyIn=1 as 0;bad.officialLinks[0].url="https://example.invalid";bad.schedule.slots=[{id:"bad",label:"bad",date:"2026-02-30",time:"25:01",timezone:"INVALID",sourceId:"missing"}];
 assert.ok(validateFreerolls([bad],sources,now).length>=3);
 const wrongMarket=fixture();wrongMarket.market.countries=["US"];assert.ok(validateFreerolls([wrongMarket],sources,now).length);
 const future=fixture();future.checkedAt="2027-01-01T00:00:00Z";assert.ok(validateFreerolls([future],sources,now).length);
});
test("source failure retains the last confirmed guide; bad proposals are isolated; stable URLs survive updates",()=>{
 const f=fixture(),good={...fixture(),description:"A substantively revised source-backed overview."};
 assert.deepEqual(stageFreerolls([f],[good],sources,[],now).data,[f]);
 const bad={...fixture(),slug:"moved-url"};const result=stageFreerolls([f],[bad,good],sources,f.sourceIds,now);
 assert.equal(result.quarantined.length,1);assert.equal(result.data[0].description,good.description);assert.equal(result.data.length,1);
 const duplicate={...good,id:"new-id",slug:"new-id"};assert.equal(stageFreerolls([f],[duplicate],sources,f.sourceIds,now).quarantined.length,1);
});
test("source timestamps cannot regress through the shared staging pipeline",async()=>{
 const {stageGuide}=await import("../src/lib/stage-guide");
 const data={sources,festivals:JSON.parse(readFileSync("data/festivals.json","utf8")),destinations:JSON.parse(readFileSync("data/destinations.json","utf8"))};
 const original=sources.find(s=>s.id===items[0].sourceIds[0])!;
 const staged=stageGuide(data,{successfulSourceIds:[original.id],sources:[{...original,checkedAt:"2026-01-01T00:00:00Z"}]},new Date());
 assert.equal(staged.quarantined.length,1);assert.deepEqual(staged.data.sources.find(s=>s.id===original.id),original);
});

test("a promotion remains active through its final venue-local date",()=>{
 const f=fixture();f.schedule.endDate="2026-09-16";f.schedule.timezone="America/Los_Angeles";
 assert.equal(freerollEnded(f,new Date("2026-09-17T03:00:00Z")),false);
 assert.equal(freerollEnded(f,new Date("2026-09-17T07:00:00Z")),true);
});

test("empty forms and tracking parameters preserve the full indexable directory",()=>{
 assert.deepEqual(parseFreerollFilters({q:" ",mode:"",country:"",state:"",entry:"",when:"",utm_source:"newsletter"}),{});
 assert.deepEqual(parseFreerollFilters({country:"GB",q:"  poker  ",utm_source:"newsletter"}),{q:"poker",country:"GB"});
 assert.deepEqual(parseFreerollFilters({country:["GB","US"]}),{});
});

test("exact state or country searches use structured eligibility, including multi-state leagues", () => {
  const ids = (q: string) => filterFreerolls(items, {q}, now).map(f=>f.id);
  for (const {code,name} of listedStates(items, now)) {
    const expected = filterFreerolls(items, {country:"US",state:code}, now).map(f=>f.id);
    assert.deepEqual(ids(code.toLowerCase()), expected);
    assert.deepEqual(ids(" " + name.toUpperCase().replace(" ", "  ") + " "), expected);
  }
  assert.ok(ids("Michigan").includes("world-tavern-poker-live"));
  assert.ok(ids("MN").includes("free-poker-network-live"));
  assert.deepEqual(ids("Ireland"),filterFreerolls(items,{country:"IE"},now).map(f=>f.id));
  assert.equal(filterFreerolls(items,{country:"GB",q:"Michigan"},now).length,0);
  assert.deepEqual(parseFreerollFilters({country:"gb",state:"NY",when:"never"}),{country:"GB"});
  assert.deepEqual(parseFreerollFilters({state:"mn",when:"week"}),{state:"MN",when:"week"});
  assert.ok(ids("GGPoker UK").includes("ggpoker-uk-freerolls"));
});

test("dated cards expire at the same 48-hour boundary as search", async () => {
  const {rankedGuides} = await import("../src/lib/freerolls");
  const f = fixture(), other = {...fixture(),id:"other",title:"ABC"};
  f.checkedAt="2026-09-14T10:00:00Z";
  f.schedule.slots=[{id:"s",label:"Venue",date:"2026-09-16",time:"12:00",timezone:"Etc/UTC",sourceId:f.sourceIds[0]}];
  assert.equal(rankedGuides([other,f],now)[0].id,f.id);
  assert.equal(filterFreerolls([f],{when:"today"},now).length,1);
  const later = new Date(now.getTime()+1);
  assert.equal(filterFreerolls([f],{when:"today"},later).length,0);
  assert.equal(rankedGuides([f,other],later)[0].id,other.id);
});

test("a dated venue cannot supply a start in a different state covered by the league", () => {
  const f=fixture();
  f.market={countries:["US"],usStates:["NJ","PA"],note:"Local rules",label:"Local"};
  f.schedule.slots=[{id:"s",label:"Venue",usState:"PA",date:"2026-09-16",time:"15:00",timezone:"America/New_York",sourceId:f.sourceIds[0]}];
  assert.equal(filterFreerolls([f],{q:"New Jersey",when:"week"},now).length,0);
  assert.equal(filterFreerolls([f],{state:"NJ",when:"today"},now).length,0);
  assert.equal(filterFreerolls([f],{q:"PA",when:"today"},now).length,1);
  assert.equal(filterFreerolls([f],{state:"NJ"},now).length,1);
});
