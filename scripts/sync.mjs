// Copie les nouveaux souvenirs de Supabase vers le dépôt (data/ + photos/).
// Lancé par .github/workflows/sync.yml. Variables : SUPABASE_URL, SUPABASE_SERVICE_KEY.
import { readFile, writeFile, unlink, mkdir } from "node:fs/promises";

const URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY || "";
if (!URL || !KEY) { console.log("Secrets Supabase absents : rien à faire."); process.exit(0); }

// Les nouvelles clés Supabase (sb_secret_…) passent seulement par l'en-tête apikey
const H = KEY.startsWith("sb_") ? { apikey: KEY } : { apikey: KEY, Authorization: `Bearer ${KEY}` };
const DATA = "data/souvenirs.json";
const okId = id => /^[a-z0-9]{6,32}$/.test(id);

const res = await fetch(`${URL}/rest/v1/souvenirs?select=*&order=created_at.asc`, { headers: H });
if (!res.ok) { console.error("Lecture Supabase impossible :", res.status, await res.text()); process.exit(1); }
const rows = await res.json();

let archive = [];
try { archive = JSON.parse(await readFile(DATA, "utf8")); } catch {}
const byId = new Map(archive.map(s => [s.id, s]));
await mkdir("photos/thumbs", { recursive: true });

async function download(path, dest) {
  const r = await fetch(`${URL}/storage/v1/object/photos/${path}`, { headers: H });
  if (!r.ok) throw new Error(`${path} : ${r.status}`);
  await writeFile(dest, Buffer.from(await r.arrayBuffer()));
}

let added = 0, removed = 0;
for (const row of rows) {
  if (!okId(row.id)) continue;
  const ext = ["mp4", "mov", "webm"].includes(row.ext) ? row.ext : "mp4";
  if (row.hidden) {
    if (byId.has(row.id)) {
      byId.delete(row.id); removed++;
      for (const f of [`photos/${row.id}.jpg`, `photos/thumbs/${row.id}.jpg`, `videos/${row.id}.${ext}`]) await unlink(f).catch(() => {});
    }
    continue;
  }
  if (byId.has(row.id)) continue;
  let photo = false, video = false;
  try {
    if (row.has_photo) {
      await download(`${row.id}.jpg`, `photos/${row.id}.jpg`);
      await download(`thumbs/${row.id}.jpg`, `photos/thumbs/${row.id}.jpg`);
      photo = true;
    }
    if (row.video) {
      await mkdir("videos", { recursive: true });
      await download(`videos/${row.id}.${ext}`, `videos/${row.id}.${ext}`);
      video = true;
    }
  } catch (e) { console.warn("Fichier pas encore disponible, réessai au prochain passage :", e.message); continue; }
  byId.set(row.id, {
    id: row.id, msg: row.msg, who: row.who, day: row.day,
    at: Date.parse(row.created_at) || 0, photo,
    ...(video ? { video: true, ext } : {})
  });
  added++;
}

const out = [...byId.values()].sort((a, b) => b.at - a.at);
await writeFile(DATA, JSON.stringify(out, null, 1) + "\n");
console.log(`Ajoutés : ${added} · Retirés : ${removed} · Total archivé : ${out.length}`);
