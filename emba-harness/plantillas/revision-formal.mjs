#!/usr/bin/env node
// Check «revision-formal» del método EMBA 1.1 (decisiones 4, 5 y 7, 04/12/2026). Copiado por nuevo-proyecto en
// scripts/revision-formal.mjs del proyecto.
//
//   - Un PR con la etiqueta tamaño-8, tamaño-13, riesgo o urgencia no se une sin una revisión formal APROBADA en
//     GitHub, hecha por una persona distinta del autor (el agente abre el PR con su cuenta; aprueba el desarrollador).
//   - riesgo sube el tamaño a 5 como mínimo: riesgo con tamaño-0 a tamaño-3 falla.
//   - Un PR lleva una sola etiqueta de tamaño.
//   - Si el proyecto tiene piezas apagadas en .claude/ajustes-harness.txt, las escribe en el resumen del check.
//
// En GitHub Actions lo corre .github/workflows/revision-formal.yml. Sin Actions: `node scripts/revision-formal.mjs
// <número de PR>` con el gh de la persona, antes de unir. Sale con 1 si el PR no se puede unir.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const TAMANOS = [0, 1, 2, 3, 5, 8, 13];
export const PIDEN_REVISION = ["tamaño-8", "tamaño-13", "riesgo", "urgencia"];

// reviews: [{ user: { login, type }, state, submitted_at }] en el orden de GitHub (más vieja primero).
export function evaluar({ etiquetas = [], autor, reviews = [] }) {
  const errores = [];
  const tamanos = etiquetas.filter((e) => /^tama(ñ|n)o-\d+$/.test(e)).map((e) => Number(e.split("-")[1]));
  if (tamanos.length > 1) errores.push(`tiene ${tamanos.length} etiquetas de tamaño; va una sola`);
  for (const t of tamanos) if (!TAMANOS.includes(t)) errores.push(`tamaño-${t} no existe (van ${TAMANOS.join(", ")})`);
  const riesgo = etiquetas.includes("riesgo");
  if (riesgo && tamanos.some((t) => t < 5)) errores.push("riesgo sube el tamaño a 5 como mínimo");
  const normal = etiquetas.map((e) => e.replace("tamano-", "tamaño-"));
  const motivos = PIDEN_REVISION.filter((e) => normal.includes(e));
  // Vale el último estado de cada revisor (una aprobación vieja que después pidió cambios no cuenta).
  const ultimo = new Map();
  for (const r of reviews) {
    if (!r?.user?.login || r.user.login === autor || r.user.type === "Bot") continue;
    if (["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(r.state)) ultimo.set(r.user.login, r.state);
  }
  const aprobadores = [...ultimo].filter(([, s]) => s === "APPROVED").map(([l]) => l);
  if (motivos.length && !aprobadores.length)
    errores.push(`lleva ${motivos.join(", ")}: necesita la revisión formal aprobada de una persona distinta de ${autor} en GitHub`);
  return { ok: errores.length === 0, errores, motivos, aprobadores };
}

export function piezasApagadas(texto) {
  return String(texto ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*$/, "").trim().match(/^apagar\s+(\S+)$/i)?.[1])
    .filter(Boolean);
}

function gh(args) {
  return JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));
}

async function main() {
  const numero = process.argv[2] ?? process.env.PR_NUMERO;
  if (!numero) {
    console.error("Uso: node scripts/revision-formal.mjs <número de PR>");
    process.exit(2);
  }
  const pr = gh(["pr", "view", String(numero), "--json", "labels,author"]);
  const repo = gh(["repo", "view", "--json", "nameWithOwner"]).nameWithOwner;
  const reviews = gh(["api", "--paginate", "--slurp", `repos/${repo}/pulls/${numero}/reviews`]).flat();
  const resultado = evaluar({ etiquetas: pr.labels.map((l) => l.name), autor: pr.author.login, reviews });
  const apagadas = existsSync(".claude/ajustes-harness.txt") ? piezasApagadas(readFileSync(".claude/ajustes-harness.txt", "utf8")) : [];
  const lineas = [
    `## Revisión formal del PR #${numero}`,
    resultado.ok ? "Se puede unir." : "**No se puede unir todavía.**",
    ...resultado.errores.map((e) => `- ${e}`),
    resultado.aprobadores.length ? `Aprobado por: ${resultado.aprobadores.join(", ")}.` : "",
    `Piezas apagadas en el proyecto: ${apagadas.length ? apagadas.join(", ") : "ninguna"}.`,
  ].filter(Boolean);
  console.log(lineas.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lineas.join("\n") + "\n");
  process.exit(resultado.ok ? 0 : 1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
