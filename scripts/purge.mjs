// Libère l'espace Supabase : supprime les photos/vidéos déjà archivées dans ce dépôt.
// Lancé par .github/workflows/sync.yml, APRÈS que l'archive a été poussée sur GitHub.
// Sécurités : ne supprime que si le fichier est bien présent (et non vide) dans le dépôt,
// et seulement pour les souvenirs publiés depuis plus de DELAI_MIN minutes.
import { readFile, writeFile, stat } from "node:fs/promises";

const DELAI_MIN = 60;
const URL = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
const KEY = process.env.SUPABASE_SERVICE_KEY || "";
if (!URL || !KEY) { console.log("Secrets Supabase absents : rien à faire."); process.exit(0); }
const H = KEY.startsWith("sb_") ? { apikey: KEY } : { apikey: KEY, Authorization: `Bearer ${KEY}` };

const archive = JSON.parse(await readFile("data/souvenirs.json", "utf8").catch(() => "[]"));
let purged = [];
try { purged = JSON.parse(await readFile("data/purged.json", "utf8")); } catch {}
const done = new Set(purged);

const ok = async f => { try { return (await stat(f)).size > 0; } catch { return false; } };
const limite = Date.now() - DELAI_MIN * 60 * 1000;

const paths = [], ids = [];
for (const s of archive) {
  if (done.has(s.id) || !(s.photo || s.video) || !(s.at < limite)) continue;
  const local = [], remote = [];
  if (s.photo) {
    local.push(`photos/${s.id}.jpg`, `photos/thumbs/${s.id}.jpg`);
    remote.push(`${s.id}.jpg`, `thumbs/${s.id}.jpg`);
  }
  if (s.video) { local.push(`videos/${s.id}.${s.ext}`); remote.push(`videos/${s.id}.${s.ext}`); }
  if ((await Promise.all(local.map(ok))).every(Boolean)) { paths.push(...remote); ids.push(s.id); }
  else console.warn(`Fichier manquant dans le dépôt pour ${s.id} : on ne supprime rien.`);
}

if (!ids.length) { console.log("Rien à libérer."); process.exit(0); }

for (let i = 0; i < paths.length; i += 100) {
  const r = await fetch(`${URL}/storage/v1/object/photos`, {
    method: "DELETE", headers: { ...H, "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: paths.slice(i, i + 100) })
  });
  if (!r.ok) { console.error("Suppression refusée :", r.status, await r.text()); process.exit(1); }
}
await writeFile("data/purged.json", JSON.stringify([...done, ...ids]) + "\n");
console.log(`Libérés dans Supabase : ${ids.length} souvenirs (${paths.length} fichiers).`);
