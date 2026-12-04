// Pruebas de la 0.4.6 (04/12/2026): los hooks de control fallan cerrados también cuando no arrancan (falta Node) o
// salen con un error distinto de 2. Claude Code 2.1.330 lo hace con «onFailure: "block"»; comprobado de punta a punta
// con la CLI (ver CHANGELOG). El hook de métricas (Stop) queda sin la marca: en Stop no debe frenar el turno.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ_HARNESS = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = JSON.parse(readFileSync(join(RAIZ_HARNESS, "hooks", "hooks.json"), "utf8"));
const hooksDe = (evento) => (config.hooks[evento] ?? []).flatMap((g) => g.hooks);

test("0.4.6: cada hook de control (PreToolUse) tiene onFailure block", () => {
  const pre = hooksDe("PreToolUse");
  assert.ok(pre.length >= 5); // 0.5.0 sumó el hook de habilidades
  for (const h of pre) assert.equal(h.onFailure, "block", `falta onFailure en ${h.command}`);
});

test("0.4.6: el hook de métricas (Stop) no bloquea si falla", () => {
  for (const h of hooksDe("Stop")) assert.notEqual(h.onFailure, "block", h.command);
});

test("0.4.6: onFailure solo usa los valores que acepta Claude Code", () => {
  for (const evento of Object.keys(config.hooks))
    for (const h of hooksDe(evento))
      if ("onFailure" in h) assert.ok(["continue", "block"].includes(h.onFailure), h.command);
});
