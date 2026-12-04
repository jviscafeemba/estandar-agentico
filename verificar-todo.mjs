#!/usr/bin/env node
// Equivalente local del CI de la prueba de concepto: corre todas las compuertas y resume.
// Uso: node verificar-todo.mjs [--brain-privado <dir>]
// 0.6.0 (método 1.2): el brain real vive en un repositorio privado aparte. Si se encuentra su copia local
// (--brain-privado, variable EMBA_BRAIN_PRIVADO o ../emba-brain junto a este repositorio), también se corre su lint.
// Si no está, la compuerta se omite y se dice.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = dirname(fileURLToPath(import.meta.url));
const i = process.argv.indexOf("--brain-privado");
const brainPrivado = resolve(i > 0 ? process.argv[i + 1] : process.env.EMBA_BRAIN_PRIVADO || join(raiz, "..", "emba-brain"));
const hayBrainPrivado = existsSync(join(brainPrivado, "INDICE.md"));

const pasos = [
  ["Pruebas del harness (hooks y scripts)", ["--test"], join(raiz, "emba-harness")],
  ["Lint del brain de empresa (ejemplo genérico)", [join(raiz, "emba-harness/scripts/lint-brain.mjs"), join(raiz, "emba-brain")], raiz],
  ...(hayBrainPrivado ? [[`Lint del brain privado (${brainPrivado})`, [join(raiz, "emba-harness/scripts/lint-brain.mjs"), brainPrivado], raiz]] : []),
  ["Brain y pruebas de demo-facturas", [join(raiz, "emba-harness/scripts/verificar-proyecto.mjs"), "proyectos/demo-facturas", "--pruebas"], raiz],
  ["Brain y pruebas de demo-inventario", [join(raiz, "emba-harness/scripts/verificar-proyecto.mjs"), "proyectos/demo-inventario", "--pruebas"], raiz],
  ["Evals (simulación) de demo-facturas", [join(raiz, "emba-harness/scripts/correr-evals.mjs"), "proyectos/demo-facturas", "--simular"], raiz],
  ["Evals (simulación) de demo-inventario", [join(raiz, "emba-harness/scripts/correr-evals.mjs"), "proyectos/demo-inventario", "--simular"], raiz],
  // Escenarios de la simulación del método v2: fallan sin el cambio, pasan con la referencia, fallan con el erróneo.
  ["Escenarios de simulación (ajuste)", [join(raiz, "emba-harness/scripts/correr-evals.mjs"), ".", "--tareas", "simulacion/escenarios.json", "--simular"], raiz],
  // E7: carriles en paralelo sobre demo-plataforma (worktrees, unión y prueba de integración oculta).
  ["Brain y pruebas de demo-plataforma", [join(raiz, "emba-harness/scripts/verificar-proyecto.mjs"), "proyectos/demo-plataforma", "--pruebas"], raiz],
  ["Carriles E7 (simulación)", [join(raiz, "emba-harness/scripts/correr-carriles.mjs"), "--simular"], raiz],
];

let fallas = 0;
for (const [nombre, args, cwd] of pasos) {
  const r = spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
  const ok = r.status === 0;
  if (!ok) fallas++;
  console.log(`${ok ? "✔" : "✖"} ${nombre}`);
  if (!ok) console.log((r.stdout + r.stderr).split("\n").map((l) => `    ${l}`).join("\n"));
}
if (!hayBrainPrivado) console.log(`- Lint del brain privado: omitido (no se encontró ${brainPrivado})`);
console.log(fallas ? `\n${fallas} compuerta(s) fallaron` : "\nTodas las compuertas en verde");
process.exit(fallas ? 1 : 0);
