import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { ANCIENT, CITIES, CLAIMS, MODELS, PLACES, type AncientWorld, type Model, type Place } from "./data";
import { Scene3D, project } from "./Scene3D";
import { GroundView } from "./GroundView";
import { Bookmark, BookOpen, Clock3, Compass, Dices, Landmark, Layers, Map as MapIcon, MapPin, Moon, NotebookPen, Pause, Play, Route, Scale, Sparkles, Sun } from "lucide-react";

const FIELDS = actionFields<typeof Actions>();
type Tab = "models" | "ground" | "ancient" | "timeline" | "sunmoon" | "routes" | "claims" | "sources" | "notes";
const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "models", label: "Models", icon: <Layers size={16} /> },
  { id: "ground", label: "Ground View", icon: <MapPin size={16} /> },
  { id: "ancient", label: "Ancient Worlds", icon: <Landmark size={16} /> },
  { id: "timeline", label: "Maps Timeline", icon: <Clock3 size={16} /> },
  { id: "sunmoon", label: "Sun & Moon", icon: <Sun size={16} /> },
  { id: "routes", label: "Routes & Distances", icon: <Route size={16} /> },
  { id: "claims", label: "Claims vs Checks", icon: <Scale size={16} /> },
  { id: "sources", label: "Sources", icon: <BookOpen size={16} /> },
  { id: "notes", label: "My Notes", icon: <NotebookPen size={16} /> },
];

function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function flatKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const pa = project(a.lat, a.lon, 20000), pb = project(b.lat, b.lon, 20000);
  return Math.hypot(pa.x - pb.x, pa.z - pb.z);
}
function bearingGlobe(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const dLon = (b.lon - a.lon) * Math.PI / 180;
  const y = Math.sin(dLon) * Math.cos(b.lat * Math.PI / 180);
  const x = Math.cos(a.lat * Math.PI / 180) * Math.sin(b.lat * Math.PI / 180) - Math.sin(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.cos(dLon);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}
function bearingFlat(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  // On monopole disc, "north" at a point points toward centre; azimuth measured from that.
  const pa = project(a.lat, a.lon), pb = project(b.lat, b.lon);
  const north = Math.atan2(-pa.x, pa.z); // direction to centre in atan2(x,-z) frame
  const dir = Math.atan2(pb.x - pa.x, -(pb.z - pa.z));
  return ((dir - north) * 180 / Math.PI + 360) % 360;
}
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
const hrs = (km: number) => { const h = km / 900; return `${Math.floor(h)}h ${String(Math.round((h % 1) * 60)).padStart(2, "0")}m`; };

export function App() {
  const [modelId, setModelId] = useState("modern-icewall");
  const model: Model = MODELS.find(m => m.id === modelId) ?? MODELS[0]!;
  const [tab, setTab] = useState<Tab>("models");
  const [time, setTime] = useState(14.5);
  const [playing, setPlaying] = useState(true);
  const [season, setSeason] = useState<"summer" | "equinox" | "winter">("equinox");
  const [preset, setPreset] = useState("top");
  const [presetNonce, setPresetNonce] = useState(0);
  const [domeOpacity, setDomeOpacity] = useState(0.14);
  const [layers, setLayers] = useState({ continents: true, grid: true, labels: true, routes: true, dome: true, paths: true, ice: true, constellations: true, clouds: true, outer: false });
  const [groundPlace, setGroundPlace] = useState<Place | null>(null);
  const [pinpoint, setPinpoint] = useState<Place | null>(null);
  const [styleMode, setStyleMode] = useState<"realistic" | "parchment">("realistic");
  const [ancientId, setAncientId] = useState<string | null>(null);
  const ancient: AncientWorld = ANCIENT.find(a => a.id === ancientId) ?? ANCIENT[0]!;
  const [fromName, setFromName] = useState("Sydney");
  const [toName, setToName] = useState("Santiago");
  const [poleNote, setPoleNote] = useState(false);
  const [search, setSearch] = useState("");
  const from = CITIES.find(c => c.name === fromName) ?? CITIES[0]!;
  const to = CITIES.find(c => c.name === toName) ?? CITIES[1]!;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setTime(t => (t + 0.04) % 24), 90);
    return () => clearInterval(id);
  }, [playing]);

  const selectModel = (m: Model) => {
    setModelId(m.id);
    setLayers(l => ({ ...l, dome: m.dome, ice: m.ice }));
  };
  const goPreset = (p: string) => { setPreset(p); setPresetNonce(n => n + 1); };
  const dropAt = (place: Place) => { setPinpoint(place); setGroundPlace(place); };
  const dropRandom = () => {
    let next = PLACES[Math.floor(Math.random() * PLACES.length)] ?? PLACES[0]!;
    if (groundPlace && next.id === groundPlace.id) next = PLACES[(PLACES.indexOf(next) + 1) % PLACES.length] ?? next;
    dropAt(next);
  };

  const queryClient = useQueryClient();
  const notesQ = useQuery({ queryKey: ["notes"], queryFn: () => api.listNotes({}) });
  const notes = notesQ.data?.notes ?? [];
  const myNote = notes.find(n => n.modelId === model.id);
  const [draft, setDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const save = useMutation({
    mutationFn: (args: { modelId: string; text: string; bookmarked: boolean }) => api.saveNote(args),
    onSuccess: () => { setNotice("Saved to your notes."); queryClient.invalidateQueries({ queryKey: ["notes"] }); },
    onError: (e) => setNotice(`Couldn't save: ${e instanceof Error ? e.message : "try again"}`),
  });
  const del = useMutation({
    mutationFn: (modelId: string) => api.deleteNote({ modelId }),
    onSuccess: () => { setDraft(null); setNotice("Note deleted."); queryClient.invalidateQueries({ queryKey: ["notes"] }); },
    onError: (e) => setNotice(`Couldn't delete: ${e instanceof Error ? e.message : "try again"}`),
  });

  const route = useMemo(() => {
    const fk = flatKm(from, to), gk = haversineKm(from, to);
    return { fk, gk, ratio: fk / gk, bg: bearingGlobe(from, to), bf: bearingFlat(from, to) };
  }, [from, to]);

  const timeLabel = `${String(Math.floor(time)).padStart(2, "0")}:${String(Math.floor((time % 1) * 60)).padStart(2, "0")}`;
  const filtered = MODELS.filter(m => (m.name + m.era + m.group).toLowerCase().includes(search.toLowerCase()));
  const allSources = useMemo(() => {
    const seen = new Map<string, { label: string; url: string; model: string }>();
    for (const m of MODELS) for (const s of m.sources) if (!seen.has(s.url)) seen.set(s.url, { ...s, model: m.name });
    for (const c of CLAIMS) if (!seen.has(c.url)) seen.set(c.url, { label: c.label, url: c.url, model: "Claims vs Checks" });
    for (const a of ANCIENT) for (const src of a.sources) if (!seen.has(src.url)) seen.set(src.url, { ...src, model: a.name });
    return [...seen.values()];
  }, []);
  const heroRef = useRef<HTMLDivElement>(null);

  const layerBtn = (key: keyof typeof layers, label: string) => (
    <button key={key} type="button" aria-pressed={layers[key]} aria-label={`Toggle ${label}`}
      onClick={() => setLayers(l => ({ ...l, [key]: !l[key] }))}
      className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold ${layers[key] ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] bg-black/40 text-[var(--dim)]"}`}>
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      {/* HERO 3D */}
      <section ref={heroRef} className="relative h-[62svh] min-h-[430px] w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_26%,#0d1c38_0%,#03060e_68%)]">
        <Scene3D model={model} time={time} playing={playing} season={season} layers={layers}
          styleMode={styleMode} ancientScene={ancientId ? ancient.scene : null}
          domeOpacity={domeOpacity} cameraPreset={preset} presetNonce={presetNonce}
          routeFrom={from} routeTo={to} onPoleClick={() => setPoleNote(v => !v)}
          pinpoint={pinpoint} onPlaceClick={(id) => { const pl = PLACES.find(x => x.id === id); if (pl) dropAt(pl); }} />
        <div className="pointer-events-none absolute left-0 right-0 top-0 pt-safe">
          <div className="flex items-start justify-between gap-3 px-4 pt-3">
            <div className="max-w-[78%] rounded-2xl bg-black/45 px-3 py-2 backdrop-blur-sm md:max-w-none md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-0">
              <p className="serif text-[11px] tracking-[0.28em] text-[var(--accent)]">RESEARCH ATLAS · CLAIMS LABELLED · CHECKS ALONGSIDE</p>
              <h1 className="serif mt-1 text-2xl font-bold leading-tight text-[#f5efdc] drop-shadow md:text-4xl">{model.name}</h1>
              <p className="mt-0.5 text-xs text-[var(--cyan)] md:text-sm">{model.era} · centre: {model.center} · edge: {model.edge}</p>
            </div>
            <div className="pointer-events-auto shrink-0 rounded-xl border border-[var(--border)] bg-black/55 px-3 py-2 text-right backdrop-blur">
              <div className="flex items-center gap-1.5 text-sm font-bold"><Sun size={15} className="text-amber-300" /> {timeLabel}</div>
              <div className="text-[11px] capitalize text-[var(--dim)]">{season === "summer" ? "N. summer · tight sun path" : season === "winter" ? "N. winter · wide sun path" : "Equinox · middle path"}</div>
            </div>
          </div>
        </div>
        {poleNote && (
          <div className="absolute left-1/2 top-[34%] w-[min(88vw,340px)] -translate-x-1/2 rounded-2xl border border-[var(--accent)] bg-[#0b1226]/95 p-4 text-center shadow-2xl" role="status">
            <Sparkles className="mx-auto text-[var(--accent)]" size={20} />
            <p className="serif mt-2 text-base italic leading-snug">“Here's the deal — every map is somebody trying to tell the truth about where they stand. Keep asking. — the Philosophy Tumbleweed”</p>
            <button type="button" onClick={() => setPoleNote(false)} className="mt-3 min-h-9 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-[var(--on-accent)]">Back to the atlas</button>
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 pb-safe">
          <div className="space-y-2 px-3 pb-3">
            <div className="flex flex-wrap items-center gap-1.5" aria-label="Camera presets">
              {([["top", "Top of Firmament"], ["inside", "Inside Looking Up"], ["side", "Side Cutaway"], ["free", "Free Orbit"]] as const).map(([p, label]) => (
                <button key={p} type="button" aria-label={`Camera: ${label}`} aria-pressed={preset === p}
                  onClick={() => goPreset(p)}
                  className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur ${preset === p ? "border-[var(--cyan)] bg-[var(--cyan)] text-[#04222e]" : "border-[var(--border)] bg-black/55 text-[var(--text)]"}`}>
                  {label}
                </button>
              ))}
              <button type="button" aria-label="Drop me somewhere random on the ground" onClick={dropRandom}
                className="ml-auto flex min-h-10 items-center gap-1.5 rounded-full bg-[#ff6b9d] px-4 py-1.5 text-xs font-bold text-[#2b0a18] shadow-lg">
                <Dices size={15} /> Drop me somewhere
              </button>
              <span className="ml-1 hidden text-[11px] text-[var(--dim)] lg:inline">Drag to rotate · tap a gold pinpoint to stand there</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-black/60 px-3 py-2 backdrop-blur">
              <button type="button" aria-label={playing ? "Pause time" : "Play time"} onClick={() => setPlaying(p => !p)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <Moon size={15} className="shrink-0 text-slate-300" />
              <input aria-label="Time of day" type="range" min={0} max={23.99} step={0.01} value={time}
                onChange={e => { setTime(Number(e.target.value)); }} className="min-w-0 flex-1" />
              <Sun size={15} className="shrink-0 text-amber-300" />
              <span className="w-12 shrink-0 text-right text-sm font-bold tabular-nums">{timeLabel}</span>
              <select aria-label="Season" value={season} onChange={e => setSeason(e.target.value as typeof season)}
                className="min-h-10 shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs font-semibold">
                <option value="summer">N. Summer</option>
                <option value="equinox">Equinox</option>
                <option value="winter">N. Winter</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* MODEL SWITCHER STRIP */}
      <nav aria-label="Choose a model" className="border-y border-[var(--border)] bg-[var(--surface)] px-3 py-2.5">
        <div className="flex flex-wrap gap-1.5">
          {MODELS.map(m => (
            <button key={m.id} type="button" aria-pressed={m.id === model.id} aria-label={`Show model ${m.name}`}
              onClick={() => selectModel(m)}
              className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold ${m.id === model.id ? "text-[#14100a]" : "border-[var(--border)] text-[var(--dim)]"}`}
              style={m.id === model.id ? { background: m.accent, borderColor: m.accent } : undefined}>
              {m.name.split("—")[0]?.trim()}
            </button>
          ))}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5" aria-label="Layers">
          <span className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-[var(--dim)]"><Layers size={13} /> LAYERS</span>
          {layerBtn("continents", "Continents")}{layerBtn("grid", "Grid / Rings")}{layerBtn("labels", "Labels")}
          {layerBtn("routes", "Routes")}{layerBtn("dome", "Dome")}{layerBtn("constellations", "Constellations")}
          {layerBtn("paths", "Celestial Paths")}{layerBtn("ice", "Ice Wall")}{layerBtn("clouds", "Clouds")}{layerBtn("outer", "Outer Lands (lore)")}
          <span className="ml-2 flex items-center gap-1" aria-label="Map style">
            <span className="text-[11px] font-bold tracking-wider text-[var(--dim)]">STYLE</span>
            {(["realistic", "parchment"] as const).map(m => (
              <button key={m} type="button" aria-pressed={styleMode === m} aria-label={`${m === "realistic" ? "Real Earth satellite" : "Parchment antique"} map style`}
                onClick={() => setStyleMode(m)}
                className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${styleMode === m ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] text-[var(--dim)]"}`}>{m === "parchment" ? "Parchment" : "Real Earth"}</button>
            ))}
          </span>
          <label className="ml-1 flex items-center gap-2 text-[11px] font-semibold text-[var(--dim)]">
            Dome opacity
            <input aria-label="Dome opacity" type="range" min={0} max={0.55} step={0.01} value={domeOpacity}
              onChange={e => setDomeOpacity(Number(e.target.value))} className="w-24" />
          </label>
        </div>
      </nav>

      {/* TABS */}
      <div className="sticky top-0 z-20 border-b border-[var(--border)] bg-[#050914]/95 pt-safe backdrop-blur">
        <div className="flex flex-wrap gap-1 px-2 py-2" role="tablist" aria-label="Atlas sections">
          {TABS.map(t => (
            <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} aria-label={t.label}
              onClick={() => setTab(t.id)}
              className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${tab === t.id ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--dim)]"}`}>
              {t.icon}{t.label}
            </button>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-10 pt-5">
        {tab === "models" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <article>
              <p className="text-[11px] font-bold tracking-[0.22em] text-[var(--accent)]">{model.group.toUpperCase()} · {model.era.toUpperCase()}</p>
              <h2 className="serif mt-1 text-3xl font-bold">{model.name}</h2>
              <div className="mt-4 space-y-4 text-[15px] leading-relaxed">
                <section><h3 className="serif text-lg font-bold text-[var(--cyan)]">Origin</h3><p className="mt-1 text-[#d8deee]">{model.origin}</p></section>
                <section><h3 className="serif text-lg font-bold text-[var(--cyan)]">Geography layout</h3><p className="mt-1 text-[#d8deee]">{model.geography}</p>
                  <p className="mt-2 text-sm"><strong className="text-[var(--accent)]">Centre:</strong> {model.center} &nbsp;·&nbsp; <strong className="text-[var(--accent)]">Edge:</strong> {model.edge}</p></section>
                <section><h3 className="serif text-lg font-bold text-[var(--cyan)]">Sun, Moon &amp; stars — the mechanism</h3><p className="mt-1 text-[#d8deee]">{model.sunMoon}</p></section>
                <section><h3 className="serif text-lg font-bold text-[var(--cyan)]">Seasons &amp; day / night</h3><p className="mt-1 text-[#d8deee]">{model.seasons}</p>
                  <button type="button" onClick={() => { setTab("sunmoon"); heroRef.current?.scrollIntoView({ behavior: "smooth" }); }}
                    className="mt-2 min-h-10 rounded-full border border-[var(--accent)] px-4 text-sm font-bold text-[var(--accent)]">Try it: Sun &amp; Moon controls ↑</button></section>
                <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
                  <h3 className="text-sm font-bold tracking-wider text-amber-300">CLAIMED EVIDENCE (as its proponents put it)</h3>
                  <p className="mt-1.5 text-[#f3e9d2]">{model.claimed}</p></section>
                <section className="rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-4">
                  <h3 className="text-sm font-bold tracking-wider text-[var(--cyan)]">KNOWN PROBLEMS / COUNTER-EVIDENCE (mainstream check)</h3>
                  <p className="mt-1.5 text-[#dceef5]">{model.problems}</p></section>
                <section><h3 className="serif text-lg font-bold text-[var(--cyan)]">Sources for this model</h3>
                  <ul className="mt-1.5 space-y-1.5">{model.sources.map(s => (
                    <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4">{s.label} ↗</a></li>
                  ))}</ul></section>
              </div>
            </article>
            <aside className="space-y-4">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <label htmlFor="model-search" className="text-sm font-bold">Search all {MODELS.length} models</label>
                <input id="model-search" type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="e.g. dome, Babylon, Ferguson…" className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-black/40 px-3 text-sm" />
                <div className="mt-3 space-y-1">
                  {filtered.map(m => (
                    <button key={m.id} type="button" aria-label={`Open ${m.name}`} onClick={() => selectModel(m)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left ${m.id === model.id ? "bg-[var(--surface2)] outline outline-1 outline-[var(--accent)]" : ""}`}>
                      <span><span className="block text-sm font-semibold leading-snug">{m.name}</span>
                      <span className="block text-[11px] text-[var(--dim)]">{m.era}</span></span>
                      {notes.find(n => n.modelId === m.id)?.bookmarked && <Bookmark size={15} className="shrink-0 text-[var(--accent)]" fill="currentColor" />}
                    </button>
                  ))}
                  {filtered.length === 0 && <p className="py-3 text-sm text-[var(--dim)]">No models match “{search}”.</p>}
                </div>
              </div>
              <NoteEditor model={model} savedText={myNote?.text ?? ""} bookmarked={myNote?.bookmarked ?? false}
                draft={draft} setDraft={setDraft} notice={notice}
                onSave={(text, bm) => save.mutate({ modelId: model.id, text, bookmarked: bm })}
                onDelete={() => del.mutate(model.id)} saving={save.isPending} />
            </aside>
          </div>
        )}


        
        {tab === "ground" && (
          <div>
            <h2 className="serif text-3xl font-bold">Ground View — stand on the disc</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
              Drop into a real pinpoint — a wheat field, a mountaintop, a desert, a shoreline, a forest, or the middle of a city —
              standing on 3D terrain that matches the place, looking up. The sky is simulated for that exact latitude and local time:
              constellations wheeling overhead, Polaris at its true altitude due north (or below the horizon in the south),
              sun and moon on their paths, the firmament dome drawn over it all. Drag to look around; run time at real speed or 1440×.
              Your pinpoint stays marked on the disc above.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" aria-label="Drop me somewhere random" onClick={dropRandom}
                className="flex min-h-12 items-center gap-2 rounded-full bg-[#ff6b9d] px-6 text-sm font-bold text-[#2b0a18]">
                <Dices size={18} /> Drop me somewhere random
              </button>
              <button type="button" aria-label="Stand in Winona Minnesota" onClick={() => dropAt(PLACES[0]!)}
                className="flex min-h-12 items-center gap-2 rounded-full border border-[var(--accent)] px-5 text-sm font-bold text-[var(--accent)]">
                <MapPin size={17} /> Stand in Winona, MN
              </button>
              {pinpoint && (
                <span className="flex items-center gap-1.5 rounded-full border border-[#ff6b9d]/60 px-4 text-xs font-semibold text-[#ffc4da]">
                  <MapPin size={14} /> Pinpoint: {pinpoint.name} ({Math.abs(pinpoint.lat).toFixed(2)}°{pinpoint.lat >= 0 ? "N" : "S"}, {Math.abs(pinpoint.lon).toFixed(2)}°{pinpoint.lon >= 0 ? "E" : "W"})
                </span>
              )}
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PLACES.map(pl => (
                <article key={pl.id} className={`rounded-2xl border p-4 ${pinpoint?.id === pl.id ? "border-[#ff6b9d] bg-[var(--surface2)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                  <p className="text-[10px] font-bold tracking-[0.2em] text-[var(--accent)]">{pl.type.toUpperCase()} · {pl.region.toUpperCase()}</p>
                  <h3 className="serif mt-1 text-lg font-bold leading-snug">{pl.name}</h3>
                  <p className="mt-0.5 text-xs text-[var(--cyan)]">{Math.abs(pl.lat).toFixed(2)}°{pl.lat >= 0 ? "N" : "S"}, {Math.abs(pl.lon).toFixed(2)}°{pl.lon >= 0 ? "E" : "W"} · elev {pl.elevation} · Polaris {pl.lat > 2 ? `${pl.lat.toFixed(0)}° up, due north` : pl.lat < -2 ? "below horizon" : "on horizon"}</p>
                  <p className="mt-1.5 line-clamp-3 text-[13px] leading-snug text-[var(--dim)]">{pl.blurb}</p>
                  <button type="button" aria-label={`Stand at ${pl.name}`} onClick={() => dropAt(pl)}
                    className="mt-3 min-h-10 w-full rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">
                    Stand here &amp; look up
                  </button>
                </article>
              ))}
            </div>
            <section className="mt-6 rounded-2xl border border-[#ff6b9d]/40 bg-[#ff6b9d]/10 p-4">
              <h3 className="serif text-lg font-bold">Other worlds outside the ice wall — connected</h3>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-[#f3dbe6]">
                Old maps drew other worlds beyond the boundary — Babylon's triangular nagû regions past the Bitter River, Elysium beyond
                Oceanus, Terra Australis in the south, Lokāloka dividing world from no-world. Modern lore joins those to the ice wall:
                extra continents (Terra Infinita / Greater Earth) behind the ring, reached through gates. Turn on the
                <strong> Outer Lands (lore)</strong> layer above to see them ringed around the disc, causeways crossing the ice to each one —
                labelled as what they are: old-map lore and modern claims, unverified. Antarctica itself is a mapped continent,
                crossed and circumnavigated; no expedition has produced coordinates for lands beyond it.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" aria-label="Toggle outer lands layer" aria-pressed={layers.outer}
                  onClick={() => { setLayers(l => ({ ...l, outer: !l.outer })); heroRef.current?.scrollIntoView({ behavior: "smooth" }); }}
                  className="min-h-10 rounded-full bg-[#ff6b9d] px-4 text-sm font-bold text-[#2b0a18]">
                  {layers.outer ? "Hide outer lands" : "Show outer lands on the disc ↑"}
                </button>
                <a href="https://drsamonline.github.io/LARGE_GLOBE/ice-wall.html" target="_blank" rel="noreferrer"
                  className="flex min-h-10 items-center rounded-full border border-[var(--accent)] px-4 text-sm font-bold text-[var(--accent)]">Beyond the ice wall — claim &amp; record ↗</a>
                <a href="https://asadwebs.com/blog/what-is-behind-the-antarctic-ice-wall" target="_blank" rel="noreferrer"
                  className="flex min-h-10 items-center rounded-full border border-[var(--accent)] px-4 text-sm font-bold text-[var(--accent)]">What's behind the ice wall — checked ↗</a>
              </div>
            </section>
          </div>
        )}

{tab === "ancient" && (
          <div>
            <h2 className="serif text-3xl font-bold">Ancient Worlds</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
              The old maps and the other worlds drawn on them — triangular lands beyond Babylon's ocean, the Duat under Egypt,
              ring-continents around Meru, nine worlds in Yggdrasil's branches, Paradise at the rim of the T-O, and the later
              lore of hollow interiors and lands beyond the ice. Pick one: it appears on the 3D model above in parchment style,
              with what the artifact actually shows kept separate from what later lore added.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Choose an ancient world">
              {ANCIENT.map(a => (
                <button key={a.id} type="button" aria-pressed={ancientId === a.id} aria-label={`Show ${a.name}`}
                  onClick={() => { setAncientId(a.id); setStyleMode("parchment");
                    const m = a.modelId ? MODELS.find(x => x.id === a.modelId) : undefined;
                    if (m) selectModel(m); }}
                  className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold ${ancientId === a.id ? "text-[#14100a]" : "border-[var(--border)] text-[var(--dim)]"}`}
                  style={ancientId === a.id ? { background: a.accent, borderColor: a.accent } : undefined}>
                  {a.name.split("—")[0]?.split("(")[0]?.trim()}
                </button>
              ))}
              {ancientId && (
                <button type="button" aria-label="Clear ancient overlay" onClick={() => { setAncientId(null); setStyleMode("realistic"); }}
                  className="min-h-9 rounded-full border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-300">Clear overlay</button>
              )}
            </div>
            <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_360px]">
              <article>
                <p className="text-[11px] font-bold tracking-[0.22em]" style={{ color: ancient.accent }}>{ancient.date.toUpperCase()}</p>
                <h3 className="serif mt-1 text-2xl font-bold leading-tight md:text-3xl">{ancient.name}</h3>
                <p className="mt-2 text-sm text-[var(--cyan)]"><strong>Where the original lives:</strong> {ancient.original}</p>
                <div className="mt-4 space-y-4 text-[15px] leading-relaxed">
                  <section><h4 className="serif text-lg font-bold text-[var(--cyan)]">What the map actually shows</h4>
                    <p className="mt-1 text-[#d8deee]">{ancient.shows}</p></section>
                  <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
                    <h4 className="text-sm font-bold tracking-wider text-amber-300">THE OTHER WORLDS ON IT</h4>
                    <p className="mt-1.5 text-[#f3e9d2]">{ancient.otherWorlds}</p></section>
                  <section className="rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-4">
                    <h4 className="text-sm font-bold tracking-wider text-[var(--cyan)]">HISTORICAL ARTIFACT vs LATER LORE</h4>
                    <p className="mt-1.5 text-[#dceef5]">{ancient.artifactVsLore}</p></section>
                  <section><h4 className="serif text-lg font-bold text-[var(--cyan)]">Sources</h4>
                    <ul className="mt-1.5 space-y-1.5">{ancient.sources.map(src => (
                      <li key={src.url}><a href={src.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4">{src.label} ↗</a></li>
                    ))}</ul></section>
                </div>
              </article>
              <aside className="space-y-4">
                <div className="rounded-2xl border border-[var(--border)] bg-[#14100a] p-4">
                  <AncientDiagram scene={ancient.scene} accent={ancient.accent} />
                  <p className="mt-2 text-center text-[11px] italic text-[var(--dim)]">Schematic redrawn for this atlas — not a photograph of the original.</p>
                  <button type="button" aria-label="Show this ancient world on the 3D model"
                    onClick={() => { setAncientId(ancient.id); setStyleMode("parchment");
                      const m = ancient.modelId ? MODELS.find(x => x.id === ancient.modelId) : undefined;
                      if (m) selectModel(m);
                      heroRef.current?.scrollIntoView({ behavior: "smooth" }); }}
                    className="mt-3 min-h-11 w-full rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">
                    Show it on the 3D model ↑
                  </button>
                  <p className="mt-2 text-center text-xs text-[var(--dim)]">Parchment style applies automatically; switch back to Real Earth any time in the Layers row.</p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <h4 className="serif font-bold">All {ANCIENT.length} ancient worlds</h4>
                  <div className="mt-2 space-y-1">
                    {ANCIENT.map(a => (
                      <button key={a.id} type="button" aria-label={`Open ${a.name}`}
                        onClick={() => { setAncientId(a.id); setStyleMode("parchment");
                          const m = a.modelId ? MODELS.find(x => x.id === a.modelId) : undefined;
                          if (m) selectModel(m); }}
                        className={`w-full rounded-xl px-3 py-2 text-left ${a.id === ancient.id && ancientId ? "bg-[var(--surface2)] outline outline-1 outline-[var(--accent)]" : ""}`}>
                        <span className="block text-sm font-semibold leading-snug">{a.name}</span>
                        <span className="block text-[11px] text-[var(--dim)]">{a.date}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}

        {tab === "timeline" && (
          <div>
            <h2 className="serif text-3xl font-bold">Maps Timeline</h2>
            <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">Four thousand years of people drawing the world flat — ancient cosmology first, then the modern revival. Tap any entry to load it in the 3D model above.</p>
            <ol className="relative mt-6 space-y-3 border-l-2 border-[var(--border)] pl-5">
              {[...MODELS].sort((a, b) => a.year - b.year).map(m => (
                <li key={m.id} className="relative">
                  <span className="absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-[var(--bg)]" style={{ background: m.accent }} />
                  <button type="button" aria-label={`Load ${m.name} in 3D`} onClick={() => { selectModel(m); heroRef.current?.scrollIntoView({ behavior: "smooth" }); }}
                    className={`w-full rounded-2xl border p-4 text-left ${m.id === model.id ? "border-[var(--accent)] bg-[var(--surface2)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                    <span className="text-[11px] font-bold tracking-wider" style={{ color: m.accent }}>{m.era.toUpperCase()} · {m.group.toUpperCase()}</span>
                    <span className="serif mt-0.5 block text-lg font-bold">{m.name}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-[var(--dim)]">{m.geography}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {tab === "sunmoon" && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h2 className="serif text-3xl font-bold">Sun &amp; Moon</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#d8deee]">
                In the disc models the Sun is a small local lamp circling above the plane, lighting a pool beneath it —
                that pool is day, everywhere else is night. The Moon circles opposite-ish, on a similar path.
                Drag the time slider on the model, or use these controls; the constellations on the firmament rotate with the hours.
              </p>
              <div className="mt-4 space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-2">
                  <button type="button" aria-label={playing ? "Pause time (Sun and Moon panel)" : "Play time (Sun and Moon panel)"} onClick={() => setPlaying(p => !p)}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                    {playing ? <Pause size={19} /> : <Play size={19} />}</button>
                  <input aria-label="Time of day (Sun and Moon panel)" type="range" min={0} max={23.99} step={0.01} value={time}
                    onChange={e => setTime(Number(e.target.value))} className="min-w-0 flex-1" />
                  <span className="text-lg font-bold tabular-nums">{timeLabel}</span>
                </div>
                <div className="flex flex-wrap gap-1.5" aria-label="Season selector">
                  {([["summer", "N. Summer — sun circles tight over north"], ["equinox", "Equinox — over the equator ring"], ["winter", "N. Winter — wide circle over south"]] as const).map(([s, label]) => (
                    <button key={s} type="button" aria-pressed={season === s} aria-label={label} onClick={() => setSeason(s)}
                      className={`min-h-10 rounded-full border px-3.5 text-xs font-bold ${season === s ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] text-[var(--dim)]"}`}>{label}</button>
                  ))}
                </div>
                <label className="flex items-center gap-3 text-sm font-semibold">Dome opacity
                  <input aria-label="Dome opacity (Sun and Moon panel)" type="range" min={0} max={0.55} step={0.01} value={domeOpacity}
                    onChange={e => setDomeOpacity(Number(e.target.value))} className="flex-1" />
                  <span className="tabular-nums text-[var(--dim)]">{Math.round(domeOpacity * 100)}%</span></label>
                <div className="flex flex-wrap gap-1.5">{layerBtn("constellations", "Constellations")}{layerBtn("dome", "Dome")}{layerBtn("paths", "Celestial Paths")}</div>
                <button type="button" onClick={() => heroRef.current?.scrollIntoView({ behavior: "smooth" })}
                  className="min-h-11 w-full rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">Watch it on the model ↑</button>
              </div>
            </div>
            <div className="space-y-4 text-[15px] leading-relaxed">
              <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
                <h3 className="text-sm font-bold tracking-wider text-amber-300">THE CLAIM</h3>
                <p className="mt-1.5">Rowbotham: Sun and Moon ~3,000 miles up. Flat Earth Society FAQ: each 32 miles across, spotlighting the disc; stars ~3,100 miles up. Seasons = the sun's circle widening and tightening between the tropics.</p>
                <a className="mt-2 inline-block text-sm font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4" target="_blank" rel="noreferrer" href="https://wiki.tfes.org/index.php?title=FAQ&oldid=240">Flat Earth Wiki FAQ ↗</a>
              </section>
              <section className="rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-4">
                <h3 className="text-sm font-bold tracking-wider text-[var(--cyan)]">THE CHECK</h3>
                <p className="mt-1.5">A sun 3,000 miles up would loom huge at noon and shrink toward evening, and could never give Antarctica a 24-hour summer sun while the Arctic has 24-hour night. Filtered photos show a constant-size sun; the Dec 2024 Antarctic expedition livestreamed the midnight sun for days.</p>
                <a className="mt-2 inline-block text-sm font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4" target="_blank" rel="noreferrer" href="https://en.wikipedia.org/wiki/The_Final_Experiment_(expedition)">The Final Experiment (2024) ↗</a>
              </section>
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <h3 className="serif text-lg font-bold">On the dome above you</h3>
                <p className="mt-1 text-[var(--dim)]">Ursa Major, Cassiopeia, Orion, Cygnus, Leo and the Southern Cross are traced on the firmament with a zodiac band — switch to <strong className="text-[var(--text)]">Inside Looking Up</strong> to stand under them, or stay on top and watch them wheel as time runs.</p>
              </section>
            </div>
          </div>
        )}

        {tab === "routes" && (
          <div>
            <h2 className="serif text-3xl font-bold">Routes &amp; Distances</h2>
            <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">Pick two cities. The gold arc flies the straight line across the monopole (Gleason) disc; distances compare that flat-model line against the globe's great circle. Southern routes are where the two maps disagree most.</p>
            <div className="mt-4 flex flex-wrap items-end gap-3">
              <label className="text-sm font-bold">From
                <select aria-label="Route from city" value={fromName} onChange={e => setFromName(e.target.value)}
                  className="mt-1 block min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm">
                  {CITIES.map(c => <option key={c.name}>{c.name}</option>)}
                </select></label>
              <label className="text-sm font-bold">To
                <select aria-label="Route to city" value={toName} onChange={e => setToName(e.target.value)}
                  className="mt-1 block min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm">
                  {CITIES.map(c => <option key={c.name}>{c.name}</option>)}
                </select></label>
              <button type="button" aria-label="Swap route cities" onClick={() => { setFromName(toName); setToName(fromName); }}
                className="min-h-11 rounded-full border border-[var(--accent)] px-4 text-sm font-bold text-[var(--accent)]">⇄ Swap</button>
              <button type="button" onClick={() => heroRef.current?.scrollIntoView({ behavior: "smooth" })}
                className="min-h-11 rounded-full bg-[var(--accent)] px-4 text-sm font-bold text-[var(--on-accent)]">See arc on model ↑</button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {([
                ["Flat-model straight line", `${fmt(route.fk)} km`, `${hrs(route.fk)} at 900 km/h`],
                ["Globe great circle", `${fmt(route.gk)} km`, `${hrs(route.gk)} at 900 km/h`],
                ["Map ÷ globe", `${route.ratio.toFixed(2)}×`, route.ratio > 1.15 ? "much longer on the disc" : route.ratio < 0.9 ? "shorter on the disc" : "maps roughly agree here"],
                ["Speed needed on disc to match globe time", `${fmt(900 * route.ratio)} km/h`, "airliners cruise ~900 km/h"],
              ] as [string,string,string][]).map(([label, big, sub]) => (
                <div key={label} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-bold tracking-wider text-[var(--dim)]">{label.toUpperCase()}</p>
                  <p className="serif mt-1 text-2xl font-bold">{big}</p><p className="text-xs text-[var(--dim)]">{sub}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <h3 className="flex items-center gap-2 font-bold"><Compass size={17} className="text-[var(--accent)]" /> Compass / azimuth tool</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                  Departing <strong className="text-[var(--text)]">{from.name}</strong> for <strong className="text-[var(--text)]">{to.name}</strong>:<br />
                  Globe initial bearing: <strong className="text-[var(--cyan)]">{route.bg.toFixed(0)}°</strong> · Flat-disc bearing (north = toward centre): <strong className="text-amber-300">{route.bf.toFixed(0)}°</strong><br />
                  On the disc, “south” is always outward toward the rim and “east/west” curve around the centre — which is why southern east–west routes balloon.
                </p>
              </section>
              <section className="rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-4">
                <h3 className="text-sm font-bold tracking-wider text-[var(--cyan)]">WORKED EXAMPLE — SYDNEY → SANTIAGO</h3>
                <p className="mt-1.5 text-sm leading-relaxed">25,660 km straight across Gleason's map vs 11,340 km on the globe (2.26×). Qantas QF27 is scheduled ~12 h 30 m — about 910 km/h on the globe, ~2,050 km/h needed on the map. Proponents cite winds/routing; the flight record follows the globe route.</p>
                <a className="mt-2 inline-block text-sm font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4" target="_blank" rel="noreferrer" href="https://flatatlas.app/guide/flat-earth-flights-southern-hemisphere">Southern flights compared ↗</a>
              </section>
            </div>
            <div className="mt-4 overflow-x-auto rounded-2xl border border-[var(--border)]">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead><tr className="bg-[var(--surface2)] text-[11px] tracking-wider text-[var(--dim)]">
                  <th className="px-4 py-3">ROUTE</th><th className="px-4 py-3">FLAT MAP</th><th className="px-4 py-3">GLOBE</th><th className="px-4 py-3">RATIO</th><th className="px-4 py-3"></th></tr></thead>
                <tbody>
                  {([["Sydney","Santiago"],["Auckland","Santiago"],["Sydney","Johannesburg"],["Perth","Johannesburg"],["Johannesburg","São Paulo"],["New York","London"],["Winona, MN","London"],["Los Angeles","Tokyo"]] as [string,string][]).map(([a, b]) => {
                    const ca = CITIES.find(c => c.name === a)!, cb = CITIES.find(c => c.name === b)!;
                    const fk = flatKm(ca, cb), gk = haversineKm(ca, cb);
                    return (<tr key={a + b} className="border-t border-[var(--border)] bg-[var(--surface)]">
                      <td className="px-4 py-2.5 font-semibold">{a} → {b}</td>
                      <td className="px-4 py-2.5 tabular-nums">{fmt(fk)} km</td>
                      <td className="px-4 py-2.5 tabular-nums">{fmt(gk)} km</td>
                      <td className="px-4 py-2.5 font-bold tabular-nums" style={{ color: fk / gk > 1.5 ? "#f0a35e" : "#7fd4e8" }}>{(fk / gk).toFixed(2)}×</td>
                      <td className="px-4 py-2.5"><button type="button" aria-label={`Plot ${a} to ${b}`} onClick={() => { setFromName(a!); setToName(b!); }}
                        className="min-h-9 rounded-full border border-[var(--border)] px-3 text-xs font-bold">Plot</button></td></tr>);
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "claims" && (
          <div>
            <h2 className="serif text-3xl font-bold">Claims vs Checks</h2>
            <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">Each claim in its proponents' terms, next to the mainstream check and a source. No mockery — just both columns, so you can weigh them.</p>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {CLAIMS.map(c => (
                <article key={c.claim} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-[11px] font-bold tracking-wider text-amber-300">CLAIM</p>
                  <p className="serif mt-1 text-lg font-bold leading-snug">{c.claim}</p>
                  <p className="mt-3 text-[11px] font-bold tracking-wider text-[var(--cyan)]">CHECK</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#d8deee]">{c.check}</p>
                  <a href={c.url} target="_blank" rel="noreferrer" className="mt-2.5 inline-block text-sm font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4">{c.label} ↗</a>
                </article>
              ))}
            </div>
          </div>
        )}

        {tab === "sources" && (
          <div>
            <h2 className="serif text-3xl font-bold">Sources</h2>
            <p className="mt-1 max-w-2xl text-sm text-[var(--dim)]">Every link below was copied from live research for this atlas — proponent, historical and mainstream-check sources alike, labelled by where they're used.</p>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--dim)]">
              Earth imagery on the 3D disc: NASA Earth Observatory / NASA GSFC — Blue Marble Next Generation (August 2004,
              Reto Stöckli), Blue Marble cloud composite, and Black Marble 2016 night lights (Suomi NPP VIIRS, Joshua Stevens /
              Miguel Román), public domain, reprojected onto the azimuthal disc for this atlas. Not live weather; no NASA endorsement.
            </p>
            <ul className="mt-5 grid gap-2 md:grid-cols-2">
              {allSources.map(s => (
                <li key={s.url} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <a href={s.url} target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent)] underline decoration-dotted underline-offset-4">{s.label} ↗</a>
                  <p className="mt-1 break-all text-xs text-[var(--dim)]">{s.url}</p>
                  <p className="mt-1 text-[11px] font-bold tracking-wider text-[var(--cyan)]">USED IN: {s.model.toUpperCase()}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "notes" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
            <div>
              <h2 className="serif text-3xl font-bold">My Notes</h2>
              <p className="mt-1 text-sm text-[var(--dim)]">Your research notes and bookmarks, saved per model. They stay here between visits.</p>
              {notesQ.isPending && <p className="mt-4 text-sm text-[var(--dim)]">Loading your notes…</p>}
              {notesQ.error && <p className="mt-4 text-sm text-red-300">Couldn't load notes. <button type="button" className="underline" onClick={() => notesQ.refetch()}>Retry</button></p>}
              <div className="mt-4 space-y-3">
                {notes.filter(n => n.text.trim() || n.bookmarked).map(n => {
                  const m = MODELS.find(x => x.id === n.modelId);
                  return (
                    <article key={n.modelId} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="serif font-bold">{m?.name ?? n.modelId}</h3>
                        {n.bookmarked && <Bookmark size={16} className="shrink-0 text-[var(--accent)]" fill="currentColor" />}
                      </div>
                      {n.text.trim() ? <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#d8deee]">{n.text}</p>
                        : <p className="mt-1.5 text-sm italic text-[var(--dim)]">Bookmarked — no note yet.</p>}
                      <p className="mt-2 text-[11px] text-[var(--dim)]">Saved {new Date(n.updatedAt).toLocaleString()}</p>
                      <button type="button" aria-label={`Open ${m?.name ?? n.modelId}`} onClick={() => { if (m) selectModel(m); setTab("models"); }}
                        className="mt-2 min-h-9 rounded-full border border-[var(--accent)] px-3.5 text-xs font-bold text-[var(--accent)]">Open model</button>
                    </article>
                  );
                })}
                {!notesQ.isPending && notes.filter(n => n.text.trim() || n.bookmarked).length === 0 && (
                  <p className="rounded-2xl border border-dashed border-[var(--border)] p-5 text-sm text-[var(--dim)]">Nothing saved yet. Pick a model, write what you notice, bookmark the ones you want to come back to.</p>
                )}
              </div>
            </div>
            <NoteEditor model={model} savedText={myNote?.text ?? ""} bookmarked={myNote?.bookmarked ?? false}
              draft={draft} setDraft={setDraft} notice={notice}
              onSave={(text, bm) => save.mutate({ modelId: model.id, text, bookmarked: bm })}
              onDelete={() => del.mutate(model.id)} saving={save.isPending} />
          </div>
        )}

        <footer className="mt-10 border-t border-[var(--border)] pt-4 text-center">
          <p className="flex items-center justify-center gap-2 text-xs text-[var(--dim)]">
            <MapIcon size={13} /> Flat Earth Map Atlas — a research tool. Claims are labelled as claims; checks sit beside them.
          </p>
          <p className="serif mt-1.5 text-[11px] italic text-[#6b7694]">It's always Wednesday in Fletchadelphia ;^)</p>
        </footer>
      </main>
      {groundPlace && (
        <GroundView key={groundPlace.id} place={groundPlace} season={season}
          onExit={() => setGroundPlace(null)}
          onRandom={dropRandom}
          onPick={(id) => { const pl = PLACES.find(x => x.id === id); if (pl) dropAt(pl); }} />
      )}
    </div>
  );
}


function AncientDiagram({ scene, accent }: { scene: string; accent: string }) {
  const ink = "#e8d5a8", dim = "#a8905e";
  const ring = (r: number, col = dim, w = 1.5, dash?: string) => (
    <circle key={r + col} cx="150" cy="150" r={r} fill="none" stroke={col} strokeWidth={w} strokeDasharray={dash} />);
  let inner: React.ReactNode = null;
  if (scene === "triangles") inner = (<>
    {ring(86, ink, 2)}{ring(98, dim)}
    {[0,1,2,3,4,5,6,7].map(i => { const a = (i / 8) * Math.PI * 2;
      return <polygon key={i} points="0,-16 13,10 -13,10" fill="none" stroke={accent} strokeWidth="2"
        transform={`translate(${150 + Math.cos(a) * 122} ${150 + Math.sin(a) * 122}) rotate(${(a * 180) / Math.PI + 90})`} />; })}
    <rect x="142" y="86" width="16" height="70" fill="none" stroke={ink} strokeWidth="2" />
    <text x="150" y="140" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">BABYLON</text>
    <text x="150" y="238" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">BITTER RIVER · NAGÛ BEYOND</text></>);
  else if (scene === "nut") inner = (<>
    <path d="M 30 210 A 130 130 0 0 1 270 210" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
    {Array.from({ length: 22 }, (_, i) => { const a = (i / 21) * Math.PI;
      return <circle key={i} cx={150 + Math.cos(a) * 130} cy={210 - Math.sin(a) * 130} r="2.4" fill="#fff2c4" />; })}
    <line x1="40" y1="222" x2="260" y2="222" stroke={ink} strokeWidth="3" />
    <path d="M 55 235 A 105 60 0 0 0 245 235" fill="none" stroke="#9b8ec4" strokeWidth="3" strokeDasharray="6 5" />
    <text x="150" y="66" textAnchor="middle" fill={ink} fontSize="13" fontFamily="Georgia">NUT · SKY</text>
    <text x="150" y="214" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">GEB · EARTH</text>
    <text x="150" y="288" textAnchor="middle" fill="#c4b5e8" fontSize="11" fontFamily="Georgia">DUAT BELOW · RA SAILS BY NIGHT</text></>);
  else if (scene === "meru") inner = (<>
    {[128, 108, 88, 68, 48].map((r, i) => ring(r, i % 2 ? dim : accent, i % 2 ? 5 : 2))}
    <polygon points="150,92 176,168 124,168" fill="none" stroke={accent} strokeWidth="3" />
    <circle cx="150" cy="88" r="7" fill={accent} />
    <text x="150" y="70" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">MERU</text>
    <text x="150" y="292" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">7 DVIPAS · 7 OCEANS · LOKĀLOKA</text></>);
  else if (scene === "canopy") inner = (<>
    <rect x="42" y="196" width="216" height="66" fill="none" stroke={ink} strokeWidth="2.5" />
    <path d="M 42 196 A 120 120 0 0 1 258 196" fill="none" stroke={accent} strokeWidth="4" />
    <line x1="150" y1="80" x2="150" y2="196" stroke={dim} strokeDasharray="4 4" />
    <text x="150" y="66" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">HEAVEN ROUND 天圓</text>
    <text x="150" y="234" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">EARTH SQUARE 地方</text>
    <text x="150" y="288" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">CORNERS BEYOND THE CANOPY ?</text></>);
  else if (scene === "yggdrasil") inner = (<>
    <path d="M150 268 L150 120 M150 160 L96 104 M150 150 L204 104 M150 130 L118 76 M150 130 L182 76 M150 268 L104 292 M150 268 L196 292" stroke="#8a6b48" strokeWidth="5" fill="none" strokeLinecap="round" />
    {([["ASGARD",150,58],["ALFHEIM",88,96],["VANAHEIM",212,96],["MIDGARD",150,176],["JÖTUNHEIM",62,168],["MUSPELHEIM",238,168],["NIFLHEIM",86,252],["SVARTALFHEIM",214,252],["HEL",150,292]] as [string,number,number][]).map(([n,x,y]) => (
      <g key={n}><circle cx={x} cy={y} r="6" fill={accent} opacity="0.85" />
      <text x={x} y={y - 12} textAnchor="middle" fill={ink} fontSize="10" fontFamily="Georgia">{n}</text></g>))}</>);
  else if (scene === "greek") inner = (<>
    {ring(118, accent, 7)}{ring(96, dim)}
    <text x="150" y="146" textAnchor="middle" fill={ink} fontSize="13" fontFamily="Georgia">OIKOUMENE</text>
    <text x="150" y="166" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">AEGEAN AT CENTRE</text>
    <text x="150" y="292" textAnchor="middle" fill={accent} fontSize="11" fontFamily="Georgia">OCEANUS · ELYSIUM BEYOND</text></>);
  else if (scene === "to" || scene === "hereford") inner = (<>
    {ring(118, ink, 2.5)}
    <line x1="150" y1="150" x2="150" y2="268" stroke={accent} strokeWidth="5" />
    <line x1="34" y1="150" x2="266" y2="150" stroke={accent} strokeWidth="5" />
    <text x="150" y="104" textAnchor="middle" fill={ink} fontSize="14" fontFamily="Georgia">ASIA</text>
    <text x="92" y="216" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">EUROPE</text>
    <text x="208" y="216" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">AFRICA</text>
    <text x="150" y="44" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">EAST · PARADISE ↑</text>
    {scene === "hereford" && <text x="150" y="292" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">JERUSALEM CENTRE · BEASTS AT RIM</text>}</>);
  else if (scene === "framauro" || scene === "pirireis") inner = (<>
    {ring(120, accent, 2)}{ring(104, dim, 1, "3 6")}
    {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2;
      return <line key={i} x1={150 + Math.cos(a) * 112} y1={150 + Math.sin(a) * 112} x2={150 + Math.cos(a) * 128} y2={150 + Math.sin(a) * 128} stroke={accent} strokeWidth="2" />; })}
    <path d="M 84 104 Q 140 70 196 108 Q 224 150 196 198 Q 150 232 104 200 Q 70 156 84 104" fill="none" stroke={ink} strokeWidth="2" />
    <text x="150" y="146" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">{scene === "framauro" ? "SOUTH AT TOP" : "ATLANTIC"}</text>
    <text x="150" y="292" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">{scene === "framauro" ? "3,000 NOTES · VENICE c.1450" : "1513 · FROM 20 CHARTS"}</text></>);
  else if (scene === "mercator") inner = (<>
    {[0,1,2,3].map(i => { const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      return <circle key={i} cx={150 + Math.cos(a) * 74} cy={150 + Math.sin(a) * 74} r="42" fill="none" stroke={ink} strokeWidth="2" />; })}
    <polygon points="150,116 164,168 136,168" fill="#2a2a33" stroke={accent} strokeWidth="2" />
    <path d="M150 150 m-8 0 a8 8 0 1 1 8 8 a16 16 0 1 1 -16 -16 a26 26 0 1 1 26 26" fill="none" stroke="#7fd4e8" strokeWidth="2" />
    <text x="150" y="104" textAnchor="middle" fill={ink} fontSize="11" fontFamily="Georgia">RUPES NIGRA</text>
    <text x="150" y="292" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">FOUR ISLANDS · WHIRLPOOL POLE</text></>);
  else if (scene === "hollow") inner = (<>
    {[122, 96, 70, 44].map((r, i) => ring(r, i % 2 ? dim : accent, 7))}
    <circle cx="150" cy="150" r="13" fill="#ffe9a8" />
    <ellipse cx="150" cy="30" rx="26" ry="8" fill="none" stroke="#7fd4e8" strokeWidth="2.5" />
    <text x="150" y="20" textAnchor="middle" fill="#bfe9f7" fontSize="11" fontFamily="Georgia">POLAR OPENING ?</text>
    <text x="150" y="292" textAnchor="middle" fill={dim} fontSize="11" fontFamily="Georgia">CONCENTRIC SHELLS · INNER SUN (LORE)</text></>);
  else inner = (<>
    {ring(82, ink, 2)}{ring(96, "#bfe9f7", 5)}
    {[0,1,2,3,4,5,6,7].map(i => { const a = (i / 8) * Math.PI * 2 + 0.3;
      return <circle key={i} cx={150 + Math.cos(a) * 126} cy={150 + Math.sin(a) * 126} r={13 + (i % 3) * 5} fill="none" stroke="#ffb3a8" strokeWidth="2" strokeDasharray="5 4" />; })}
    <text x="150" y="146" textAnchor="middle" fill={ink} fontSize="12" fontFamily="Georgia">KNOWN WORLD</text>
    <text x="150" y="292" textAnchor="middle" fill="#ffb3a8" fontSize="11" fontFamily="Georgia">CLAIMED LANDS BEYOND ?</text></>);
  return (
    <svg viewBox="0 0 300 300" className="mx-auto w-full max-w-[320px]" role="img" aria-label={`Schematic diagram: ${scene}`}>
      <rect x="4" y="4" width="292" height="292" rx="14" fill="#1d1608" stroke="#4a3a1c" />
      {inner}
    </svg>
  );
}

function NoteEditor(props: {
  model: Model; savedText: string; bookmarked: boolean;
  draft: string | null; setDraft: (v: string | null) => void; notice: string;
  onSave: (text: string, bookmarked: boolean) => void; onDelete: () => void; saving: boolean;
}) {
  const text = props.draft ?? props.savedText;
  const [bm, setBm] = useState<boolean | null>(null);
  const bookmarked = bm ?? props.bookmarked;
  useEffect(() => { setBm(null); }, [props.model.id]);
  return (
    <div className="h-fit rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <h3 className="serif text-lg font-bold">Your notes — {props.model.name.split("—")[0]?.trim()}</h3>
      <label htmlFor={`note-${props.model.id}`} className="mt-2 block text-xs font-bold tracking-wider text-[var(--dim)]">RESEARCH NOTE</label>
      <textarea id={`note-${props.model.id}`} {...FIELDS.saveNote.text} value={text}
        onChange={e => props.setDraft(e.target.value)} rows={5}
        placeholder="What do you notice? Questions to chase, things to test…"
        className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-black/40 px-3 py-2.5 text-sm leading-relaxed" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={bookmarked} aria-label={bookmarked ? "Remove bookmark" : "Bookmark this model"}
          onClick={() => setBm(!bookmarked)}
          className={`flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold ${bookmarked ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] text-[var(--dim)]"}`}>
          <Bookmark size={15} fill={bookmarked ? "currentColor" : "none"} /> {bookmarked ? "Bookmarked" : "Bookmark"}
        </button>
        <button type="button" disabled={props.saving} aria-label="Save note"
          onClick={() => props.onSave(text, bookmarked)}
          className="min-h-10 rounded-full bg-[var(--accent)] px-5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-60">
          {props.saving ? "Saving…" : "Save note"}</button>
        {(props.savedText || props.bookmarked) && (
          <button type="button" aria-label="Delete saved note" onClick={props.onDelete}
            className="min-h-10 rounded-full border border-red-400/50 px-3.5 text-sm font-semibold text-red-300">Delete</button>
        )}
      </div>
      {props.notice && <p role="status" className="mt-2.5 text-sm text-[var(--cyan)]">{props.notice}</p>}
    </div>
  );
}
