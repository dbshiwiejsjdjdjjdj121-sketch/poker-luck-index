"use client";

import Link from "next/link";
import { useState } from "react";
import type { FreerollFilters } from "@/lib/guide-types";

type Choice = { code: string; name: string };

export function FreerollForm({ filters, states, countries }: {
  filters: FreerollFilters; states: Choice[]; countries: Choice[];
}) {
  const [country, setCountry] = useState(filters.country || "");
  const [state, setState] = useState(filters.state || "");
  const advanced = [filters.mode, filters.entry, filters.when].filter(Boolean).length;
  return <form id="filters" className="fr-filters" action="/freerolls#results">
    <label className="fr-search">Search guides
      <input type="search" name="q" defaultValue={filters.q} placeholder="State, program or brand"/>
    </label>
    <label>Eligible country
      <select name="country" value={country} onChange={e => {
        setCountry(e.target.value);
        if (e.target.value && e.target.value !== "US") setState("");
      }}>
        <option value="">All countries</option>
        {countries.map(c => <option value={c.code} key={c.code}>{c.name}</option>)}
      </select>
    </label>
    <label>US state
      <select name="state" disabled={!!country && country !== "US"} value={state} onChange={e => setState(e.target.value)}>
        <option value="">All states</option>
        {states.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
      </select>
    </label>
    <details className="fr-advanced">
      <summary>Format, entry & dates{advanced > 0 && ` (${advanced})`}</summary>
      <div>
        <label>Format<select name="mode" defaultValue={filters.mode || ""}>
          <option value="">All formats</option><option value="online">Online</option><option value="live">Live / local</option>
        </select></label>
        <label>Entry<select name="entry" defaultValue={filters.entry || ""}>
          <option value="">All conditions</option><option value="no-deposit">No deposit required</option>
        </select></label>
        <label>Published starts<select name="when" defaultValue={filters.when || ""}>
          <option value="">All programs</option><option value="today">Today (local)</option><option value="week">Next 7 days</option>
        </select></label>
      </div>
    </details>
    <div className="fr-actions">
      <button className="button" type="submit">Apply filters</button>
      <Link className="text-link" href="/freerolls">Clear filters</Link>
    </div>
  </form>;
}
