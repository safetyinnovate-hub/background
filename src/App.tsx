import React, { useMemo, useState, useEffect } from "react";

// ---- Mock data -------------------------------------------------------------
const MOCK_RESULTS = Array.from({ length: 6 }).map((_, i) => ({
  id: `res-${i + 1}`,
  name: ["Alex Carter", "Jordan Lee", "Taylor Morgan", "Sam Nguyen", "Jamie Patel", "Riley Chen"][i],
  dob: ["1987-04-02", "1991-10-18", "1979-06-11", "1995-12-07", "1983-03-22", "1990-09-14"][i],
  lastSeen: ["Melbourne, VIC", "Sydney, NSW", "Brisbane, QLD", "Adelaide, SA", "Perth, WA", "Hobart, TAS"][i],
  riskFlags: i % 2 === 0 ? ["Traffic", "Civil"] : ["No hits"],
  sources: ["Court", "Property", "ASIC", "Social", "Directories"].slice(0, 3 + (i % 3)),
  emails: ["alex@example.com", "alex.carter@workmail.com"].slice(0, 1 + (i % 2)),
  phones: ["0412 345 678", "+61 3 9010 1111"].slice(0, 1 + (i % 2)),
}));

const RECORD_TYPES = [
  { key: "criminal", label: "Criminal & Court" },
  { key: "civil", label: "Civil & Liens" },
  { key: "property", label: "Property & Titles" },
  { key: "corporate", label: "Business/ASIC" },
  { key: "identity", label: "Identity/Watchlists" },
  { key: "social", label: "Social & Web" },
  { key: "traffic", label: "Traffic/Driving" },
];

const ROLES = ["Admin", "Analyst", "Viewer"] as const;

const Section = ({ title, children, actions }: any) => (
  <section className="mb-8">
    <div className="mb-3 flex items-end justify-between gap-4">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {actions}
    </div>
    <div className="rounded-2xl border bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">{children}</div>
  </section>
);

const Badge = ({ children }: any) => (
  <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-xs dark:border-gray-600">{children}</span>
);

const Toggle = ({ checked, onChange, label }: any) => (
  <label className="flex cursor-pointer items-center gap-2">
    <input type="checkbox" className="accent-black" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="text-sm">{label}</span>
  </label>
);

export default function App() {
  const [mode, setMode] = useState<"person" | "phone" | "email" | "address" | "company">("person");
  const [query, setQuery] = useState("");
  const [state, setState] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [recordTypes, setRecordTypes] = useState<string[]>(["criminal", "property", "corporate"]);
  const [exact, setExact] = useState(false);
  const [consent, setConsent] = useState(true);
  const [results, setResults] = useState(MOCK_RESULTS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [alertsOn, setAlertsOn] = useState(true);
  const [saveSearchName, setSaveSearchName] = useState("");
  const [showApiKeys, setShowApiKeys] = useState(false);

  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("bc_dark") === "1";
  });
  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("bc_dark", "1");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.removeItem("bc_dark");
    }
  }, [dark]);

  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("bc_onboarded") !== "1";
  });

  const [totalQueries, setTotalQueries] = useState(128);
  const [alertsTriggered, setAlertsTriggered] = useState(12);
  const [savedReports, setSavedReports] = useState(34);

  const [team, setTeam] = useState(
    [
      { id: "u1", name: "You (Owner)", email: "you@example.com", role: "Admin" as typeof ROLES[number] },
      { id: "u2", name: "Case Analyst A", email: "analyst.a@example.com", role: "Analyst" as typeof ROLES[number] },
      { id: "u3", name: "Read-only Reviewer", email: "reviewer@example.com", role: "Viewer" as typeof ROLES[number] },
    ]
  );

  const [showBatch, setShowBatch] = useState(false);
  const [batchCSV, setBatchCSV] = useState<string>(`name,city\nAlex Carter,Melbourne\nTaylor Morgan,Brisbane`);

  const [showAccount, setShowAccount] = useState(false);
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);

  const facets = useMemo(() => {
    const states = new Map<string, number>();
    results.forEach((r) => {
      const s = (r.lastSeen.split(", ")[1] || "").trim();
      states.set(s, (states.get(s) || 0) + 1);
    });
    return Array.from(states.entries()).map(([k, v]) => ({ k, v }));
  }, [results]);

  const toggleRecordType = (k: string) =>
    setRecordTypes((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));

  const runSearch = () => {
    const q = query.trim().toLowerCase();
    const filtered = MOCK_RESULTS.filter((r) =>
      [r.name, ...r.emails, ...r.phones, r.lastSeen].some((val) => val.toLowerCase().includes(q))
    );
    const next = filtered.length ? filtered : MOCK_RESULTS;
    setResults(next);
    setTotalQueries((n) => n + 1);
  };

  const toggleSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const exportJSON = () => {
    const chosen = results.filter((r) => selectedIds.includes(r.id));
    const blob = new Blob([JSON.stringify({ generated: new Date().toISOString(), records: chosen }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `background-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSavedReports((n) => n + 1);
  };

  const exportPDF = () => {
    const chosen = results.filter((r) => selectedIds.includes(r.id));
    const html = `<!doctype html><html><head><meta charset="utf-8" />
      <title>Background Report</title>
      <style>
        body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:24px}
        h1{font-size:20px;margin:0 0 12px}
        .card{border:1px solid #ddd;border-radius:12px;padding:12px;margin:8px 0}
        .small{color:#555;font-size:12px}
      </style></head><body>
      <h1>Background Report</h1>
      <div class="small">Generated ${new Date().toLocaleString()}</div>
      ${chosen
        .map(
          (r) => `<div class="card"><strong>${r.name}</strong><div class="small">DOB: ${r.dob} • Last seen: ${r.lastSeen}</div>
                    <div>Sources: ${r.sources.join(", ")}</div>
                    <div>Contacts: ${[...r.emails, ...r.phones].join(" • ")}</div></div>`
        )
        .join("")}
      <script>window.onload=() => window.print()</script>
    </body></html>`;
    const w = window.open("");
    if (w) {
      w.document.write(html);
      w.document.close();
    }
    setSavedReports((n) => n + 1);
  };

  const exportDOCX = () => {
    const chosen = results.filter((r) => selectedIds.includes(r.id));
    const doc = [
      "<html><body>",
      `<h1>Background Report</h1><p>Generated ${new Date().toLocaleString()}</p>`,
      ...chosen.map(
        (r) => `<h2>${r.name}</h2><p>DOB: ${r.dob} • Last seen: ${r.lastSeen}</p><p><b>Sources:</b> ${r.sources.join(", ")}</p><p><b>Contacts:</b> ${
          [...r.emails, ...r.phones].join(" • ")
        }</p>`
      ),
      "</body></html>",
    ].join("");
    const blob = new Blob([doc], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `background-report-${Date.now()}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    setSavedReports((n) => n + 1);
  };

  const runBatch = () => {
    const rows = batchCSV
      .split(/\\r?\\n/) // lines
      .map((l) => l.split(",").map((s) => s.trim()))
      .filter((cells) => cells.length >= 1 && cells.some((c) => c.length));
    const body = rows[0] && rows[0][0].toLowerCase().includes("name") ? rows.slice(1) : rows;
    body.forEach(() => setTotalQueries((n) => n + 1));
    setShowBatch(false);
    setAlertsTriggered((n) => n + Math.max(0, body.length - 1));
  };

  const setRole = (id: string, role: typeof ROLES[number]) =>
    setTeam((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));

  return (
    <div className={`min-h-screen ${dark ? "bg-gray-900 text-gray-100" : "bg-gray-50 text-gray-900"}`}>
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur dark:border-gray-700 dark:bg-gray-900/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-white">BC</div>
            <div>
              <div className="text-sm font-medium uppercase tracking-widest">BackgroundCheck</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Investigator-grade people & entity search</div>
            </div>
          </div>
          <nav className="hidden items-center gap-2 md:flex">
            <a className="rounded-lg px-3 py-2 text-sm hover:underline" href="#dashboard">Dashboard</a>
            <a className="rounded-lg px-3 py-2 text-sm hover:underline" href="#search">Search</a>
            <a className="rounded-lg px-3 py-2 text-sm hover:underline" href="#pricing">Pricing</a>
            <a className="rounded-lg px-3 py-2 text-sm hover:underline" href="#compliance">Compliance</a>
            <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setShowBatch(true)}>Batch</button>
            <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setShowApiKeys(true)}>API Keys</button>
            <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setShowAccount(true)}>Account</button>
            <button className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white" onClick={() => setDark((d) => !d)}>
              {dark ? "Light" : "Dark"}
            </button>
          </nav>
        </div>
      </header>

      <section className="border-b bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="mx-auto grid max-w-7xl gap-6 p-6 md:grid-cols-2 md:items-center">
          <div>
            <h1 className="mb-3 text-3xl font-bold leading-tight md:text-4xl">
              Unified Background Checks for People, Phones, Emails, Addresses & Companies
            </h1>
            <p className="mb-4 text-gray-600 dark:text-gray-300">
              Search public, corporate and court records, compile instant reports, and set alerts across Australia &
              beyond. Built for investigators, compliance, and risk teams.
            </p>
            <ul className="mb-6 grid grid-cols-1 gap-2 text-sm md:grid-cols-2">
              <li>• Court & criminal, civil, traffic</li>
              <li>• Property titles & ASIC business info</li>
              <li>• Reverse phone/email & social web</li>
              <li>• Watchlists (PEP/AML) & identity checks</li>
              <li>• Consent workflows & audit logs</li>
              <li>• Alerts, saved searches & API</li>
            </ul>
            <div className="flex gap-3">
              <a href="#search" className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white">Try the demo</a>
              <a href="#pricing" className="rounded-xl border px-4 py-2 text-sm font-medium">See pricing</a>
            </div>
          </div>
          <div className="rounded-2xl border bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
            <div className="rounded-xl border bg-white p-3 shadow dark:border-gray-700 dark:bg-gray-900">
              <p className="text-xs text-gray-500 dark:text-gray-400">Demo Screenshot</p>
              <div className="mt-2 h-48 rounded-lg border bg-gray-100 dark:border-gray-700 dark:bg-gray-800" />
            </div>
          </div>
        </div>
      </section>

      <main id="dashboard" className="mx-auto max-w-7xl p-6">
        <Section title="Dashboard & Analytics" actions={<span className="text-xs text-gray-500">Mock data</span>}>
          <div className="grid gap-4 md:grid-cols-3">
            {[{label:"Total queries",val:totalQueries},{label:"Alerts triggered",val:alertsTriggered},{label:"Saved reports",val:savedReports}].map((s)=> (
              <div key={s.label} className="rounded-xl border p-4 text-center dark:border-gray-700">
                <div className="text-sm text-gray-500 dark:text-gray-400">{s.label}</div>
                <div className="text-3xl font-bold">{s.val}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border p-4 dark:border-gray-700">
              <div className="mb-2 text-sm font-semibold">Queries by record type</div>
              <div className="space-y-2 text-sm">
                {RECORD_TYPES.map((r) => (
                  <div key={r.key} className="flex items-center gap-3">
                    <span className="w-32">{r.label}</span>
                    <progress className="h-2 w-full" max={100} value={Math.floor(Math.random()*90)+10} />
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border p-4 dark:border-gray-700">
              <div className="mb-2 text-sm font-semibold">Usage this month</div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-3"><span className="w-32">Requests</span><progress className="h-2 w-full" max={1000} value={totalQueries % 1000} /></div>
                <div className="flex items-center gap-3"><span className="w-32">Spend</span><progress className="h-2 w-full" max={100} value={(totalQueries/10)%100} /></div>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Team & Access Control" actions={<button className="rounded-xl border px-3 py-1.5 text-xs">Invite</button>}>
          <div className="grid gap-2">
            {team.map((u) => (
              <div key={u.id} className="flex flex-col items-start justify-between gap-3 rounded-xl border p-3 md:flex-row md:items-center dark:border-gray-700">
                <div>
                  <div className="text-sm font-semibold">{u.name}</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">{u.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs">Role</span>
                  <select value={u.role} onChange={(e) => setRole(u.id, e.target.value as any)} className="rounded-xl border px-2 py-1 text-sm dark:border-gray-700 dark:bg-gray-900">
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                  <button className="rounded-xl border px-3 py-1.5 text-xs">Deactivate</button>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">Admins can manage API keys and billing; Analysts can run searches and create reports; Viewers can read-only.</p>
        </Section>
      </main>

      <main id="search" className="mx-auto max-w-7xl p-6">
        <Section
          title="Search"
          actions={
            <div className="hidden items-center gap-2 md:flex">
              <Toggle checked={alertsOn} onChange={setAlertsOn} label="Enable alerts for new hits" />
              <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setShowBatch(true)}>Batch</button>
              <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setShowApiKeys(true)}>
                API Keys
              </button>
            </div>
          }
        >
          <div className="mb-3 flex flex-wrap gap-2">
            {(
              [
                { k: "person", label: "Person" },
                { k: "phone", label: "Reverse Phone" },
                { k: "email", label: "Reverse Email" },
                { k: "address", label: "Address" },
                { k: "company", label: "Company (ASIC)" },
              ] as const
            ).map(({ k, label }) => (
              <button
                key={k}
                onClick={() => setMode(k)}
                className={`rounded-xl border px-3 py-1.5 text-sm ${
                  mode === k ? "bg-black text-white" : "bg-white hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 md:flex-row">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === "person"
                  ? "Name (e.g., Alex Carter) + city/state"
                  : mode === "phone"
                  ? "Phone number (e.g., 0412 345 678)"
                  : mode === "email"
                  ? "Email address"
                  : mode === "address"
                  ? "Street address, suburb, state"
                  : "Company name / ACN / ABN"
              }
              className="w-full rounded-xl border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
            />
            <select value={state} onChange={(e) => setState(e.target.value)} className="rounded-xl border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900">
              <option value="">All states</option>
              {["VIC", "NSW", "QLD", "SA", "WA", "TAS", "ACT", "NT"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input value={fromDate} onChange={(e) => setFromDate(e.target.value)} type="date" className="rounded-xl border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900" />
            <input value={toDate} onChange={(e) => setToDate(e.target.value)} type="date" className="rounded-xl border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900" />
            <button onClick={runSearch} className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white">
              Run search
            </button>
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border p-3 dark:border-gray-700 dark:bg-gray-900">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Record Types</div>
              <div className="flex flex-wrap gap-2">
                {RECORD_TYPES.map((rt) => (
                  <button
                    key={rt.key}
                    onClick={() => toggleRecordType(rt.key)}
                    className={`rounded-full border px-3 py-1 text-xs ${
                      recordTypes.includes(rt.key) ? "bg-black text-white" : "bg-white hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900"
                    }`}
                  >
                    {rt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border p-3 dark:border-gray-700 dark:bg-gray-900">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Matching</div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Exact match only</span>
                <input type="checkbox" className="accent-black" checked={exact} onChange={(e) => setExact(e.target.checked)} />
              </div>
            </div>
            <div className="rounded-xl border p-3 dark:border-gray-700 dark:bg-gray-900">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">Consent</div>
              <Toggle checked={consent} onChange={setConsent} label="I have a lawful basis and the subject's consent where required" />
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                For employment/tenancy, use FCRA/APP-compliant workflows. All queries are logged.
              </p>
            </div>
          </div>
        </Section>

        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-8">
            <Section
              title={`Results ${results.length ? `(${results.length})` : ""}`}
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  <button className="rounded-xl border px-3 py-2 text-sm disabled:opacity-50" disabled={!selectedIds.length} onClick={exportJSON}>
                    Export JSON ({selectedIds.length})
                  </button>
                  <button className="rounded-xl border px-3 py-2 text-sm disabled:opacity-50" disabled={!selectedIds.length} onClick={exportPDF}>
                    Export PDF
                  </button>
                  <button className="rounded-xl border px-3 py-2 text-sm disabled:opacity-50" disabled={!selectedIds.length} onClick={exportDOCX}>
                    Export DOCX
                  </button>
                  <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setSelectedIds(results.map((r) => r.id))}>
                    Select all
                  </button>
                </div>
              }
            >
              <div className="grid gap-3">
                {results.map((r) => (
                  <div key={r.id} className="flex flex-col gap-3 rounded-xl border p-3 md:flex-row md:items-center md:justify-between dark:border-gray-700">
                    <div className="flex items-start gap-3">
                      <input type="checkbox" className="mt-1 accent-black" checked={selectedIds.includes(r.id)} onChange={() => toggleSelect(r.id)} />
                      <div>
                        <div className="text-sm font-semibold">{r.name}</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">DOB: {r.dob} • Last seen: {r.lastSeen}</div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {r.riskFlags.map((f) => (
                            <Badge key={f}>{f}</Badge>
                          ))}
                        </div>
                        <div className="mt-2 grid grid-cols-1 gap-2 text-xs md:grid-cols-2">
                          <div>
                            <div className="font-medium">Sources</div>
                            <div className="text-gray-600 dark:text-gray-300">{r.sources.join(", ")}</div>
                          </div>
                          <div>
                            <div className="font-medium">Contacts</div>
                            <div className="text-gray-600 dark:text-gray-300">{[...r.emails, ...r.phones].join(" • ")}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="rounded-xl border px-3 py-1.5 text-xs">Full Report</button>
                      <button className="rounded-xl border px-3 py-1.5 text-xs">Save</button>
                      <button className="rounded-xl border px-3 py-1.5 text-xs" onClick={() => setAlertsTriggered((n) => n + 1)}>Alert</button>
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          </div>

          <div className="md:col-span-4">
            <Section title="Quick Filters">
              <div className="flex flex-wrap gap-2">
                {facets.map((f) => (
                  <button key={f.k} className="rounded-full border px-3 py-1 text-xs hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900">
                    {f.k} ({f.v})
                  </button>
                ))}
              </div>
            </Section>
            <Section title="Save this search" actions={<button className="rounded-xl border px-3 py-1.5 text-xs">Manage</button>}>
              <div className="flex gap-2">
                <input
                  value={saveSearchName}
                  onChange={(e) => setSaveSearchName(e.target.value)}
                  placeholder="Name this search"
                  className="w-full rounded-xl border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                />
                <button className="rounded-xl bg-black px-3 py-2 text-sm text-white">Save</button>
              </div>
              {alertsOn && <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">Alerts will notify you of new matching records.</p>}
            </Section>
          </div>
        </div>

        <section id="compliance" className="mt-2">
          <div className="rounded-2xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-2 text-sm font-semibold">Compliance & Lawful Use</div>
            <p className="text-sm text-gray-700 dark:text-gray-300">
              Use of this platform must comply with applicable laws, including Australia’s Privacy Act and Australian
              Privacy Principles (APPs). For employment/tenancy screening, ensure FCRA-equivalent and state-based rules
              are followed and obtain subject consent. All activity is logged. Data sources include public records,
              licensed datasets, and user-supplied information. Misuse may result in account termination.
            </p>
          </div>
        </section>

        <section id="pricing" className="mt-8">
          <h2 className="mb-3 text-xl font-semibold tracking-tight">Pricing</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { name: "Starter", price: "$79/mo", features: ["100 queries", "Core sources", "Email support"] },
              { name: "Pro", price: "$199/mo", features: ["500 queries", "All sources + alerts", "Priority support", "Report builder"] },
              { name: "Enterprise", price: "Custom", features: ["Unlimited seats", "Audit log & SSO", "DPA + SLAs", "API access"] },
            ].map((t) => (
              <div key={t.name} className="rounded-2xl border bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                <div className="mb-1 text-sm font-medium text-gray-500 dark:text-gray-400">{t.name}</div>
                <div className="mb-3 text-3xl font-bold">{t.price}</div>
                <ul className="mb-4 text-sm text-gray-700 dark:text-gray-300">
                  {t.features.map((f) => (
                    <li key={f}>• {f}</li>
                  ))}
                </ul>
                <button className="w-full rounded-xl bg-black px-4 py-2 text-sm font-medium text-white">Choose</button>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-2 text-sm font-semibold">Audit Log (stub)</div>
            <div className="h-32 rounded-xl border bg-gray-50 p-3 text-xs text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
              All searches and exports will appear here with timestamp, IP, user, purpose, and consent proof.
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-2 text-sm font-semibold">API Usage Metrics</div>
            <ul className="text-sm text-gray-700 dark:text-gray-300">
              <li>• Requests (30d): {totalQueries}</li>
              <li>• Alerts fired (30d): {alertsTriggered}</li>
              <li>• Reports saved (30d): {savedReports}</li>
              <li>• Rate limit: 60 req/min (example)</li>
              <li>• Webhook health: OK</li>
            </ul>
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="mx-auto grid max-w-7xl gap-4 p-6 md:grid-cols-3">
          <div>
            <div className="text-sm font-semibold">BackgroundCheck</div>
            <p className="text-sm text-gray-600 dark:text-gray-400">© {new Date().getFullYear()} All rights reserved.</p>
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <div className="font-medium">Data Sources</div>
            <p>Courts, corporate registries (ASIC), property/title, sanctions/PEP, directories, web & social.</p>
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            <div className="font-medium">Contact</div>
            <p>support@example.com</p>
          </div>
        </div>
      </footer>

      {showApiKeys && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border bg-white p-4 shadow-xl dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-sm font-semibold">API Keys</div>
              <button className="rounded-lg border px-2 py-1 text-xs" onClick={() => setShowApiKeys(false)}>
                Close
              </button>
            </div>
            <div className="rounded-xl border bg-gray-50 p-3 text-xs text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              <p>• Publishable key: <span className="select-all">pk_live_xxxxxxxxxxxxxxxxx</span></p>
              <p>• Secret key: <span className="select-all">sk_live_xxxxxxxxxxxxxxxxx</span></p>
            </div>
            <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">Rotate keys regularly. Use per-project keys and IP allow-lists.</p>
          </div>
        </div>
      )}

      {showBatch && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-2xl border bg-white p-4 shadow-xl dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-sm font-semibold">Batch Upload (CSV)</div>
              <button className="rounded-lg border px-2 py-1 text-xs" onClick={() => setShowBatch(false)}>Close</button>
            </div>
            <p className="mb-2 text-xs text-gray-600 dark:text-gray-400">Columns example: name, city, state, phone, email</p>
            <textarea value={batchCSV} onChange={(e) => setBatchCSV(e.target.value)} className="h-48 w-full rounded-xl border p-2 text-sm dark:border-gray-700 dark:bg-gray-900" />
            <div className="mt-3 flex justify-end gap-2">
              <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setBatchCSV(`name,city\nJane Doe,Sydney\nSam Nguyen,Adelaide`)}>Load example</button>
              <button className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white" onClick={runBatch}>Run batch</button>
            </div>
          </div>
        </div>
      )}

      {showAccount && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl border bg-white p-4 shadow-xl dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-sm font-semibold">Account & Security</div>
              <button className="rounded-lg border px-2 py-1 text-xs" onClick={() => setShowAccount(false)}>Close</button>
            </div>
            <div className="space-y-3 text-sm">
              <div className="rounded-xl border p-3 dark:border-gray-700">
                <div className="font-medium">Two-Factor Authentication (2FA)</div>
                <p className="text-xs text-gray-600 dark:text-gray-400">Scan the QR with your authenticator app, then enter the 6-digit code.</p>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {[...Array(5)].map((_,i) => <div key={i} className="h-20 rounded-lg border bg-gray-100 dark:border-gray-700 dark:bg-gray-800" />)}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input placeholder="123 456" className="w-32 rounded-xl border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900" />
                  <button className="rounded-xl bg-black px-3 py-2 text-sm text-white" onClick={() => setTwoFAEnabled(true)}>Enable</button>
                  {twoFAEnabled && <span className="text-xs text-green-600">Enabled</span>}
                </div>
              </div>
              <div className="rounded-xl border p-3 dark:border-gray-700">
                <div className="font-medium">Sessions</div>
                <p className="text-xs text-gray-600 dark:text-gray-400">Manage active devices and sign out from others.</p>
                <button className="mt-2 rounded-xl border px-3 py-2 text-xs">Sign out of other sessions</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showOnboarding && (
        <div className="fixed inset-0 z-30 grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border bg-white p-5 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <h3 className="mb-2 text-lg font-semibold">Welcome to BackgroundCheck</h3>
            <ol className="mb-4 list-decimal space-y-2 pl-4 text-sm">
              <li>Choose a search mode (Person, Phone, Email, Address, Company).</li>
              <li>Confirm you have a lawful basis & consent where required.</li>
              <li>Run a search, select hits, then export a client-ready report.</li>
              <li>Save the search and enable alerts for new records.</li>
              <li>Invite teammates and set roles (Admin/Analyst/Viewer).</li>
            </ol>
            <div className="flex justify-end gap-2">
              <button className="rounded-xl border px-3 py-2 text-sm" onClick={() => setShowOnboarding(false)}>Maybe later</button>
              <button
                className="rounded-xl bg-black px-4 py-2 text-sm font-medium text-white"
                onClick={() => { localStorage.setItem("bc_onboarded", "1"); setShowOnboarding(false); }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}