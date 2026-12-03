// Pruebas de la 0.4.4 (parche de seguridad del 03/12/2026): autorizar pruebas solo con una persona que ve el diálogo
// (C-14 de ai-desempeno) y la salida por WebSearch, artefactos y herramientas MCP.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { hayPersonaQueVe, salidaARed } from "../hooks/lib/reglas-v3.mjs";

const RAIZ_HARNESS = join(dirname(fileURLToPath(import.meta.url)), "..");
const correrHook = (hook, entrada, proyecto) =>
  spawnSync(process.execPath, [join(RAIZ_HARNESS, "hooks", hook)], { input: JSON.stringify(entrada), encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: proyecto } });
const proyecto = (prefijo) => realpathSync.native(mkdtempSync(join(tmpdir(), prefijo)));

// ---------- E4: autorizar sin persona ----------
test("hayPersonaQueVe: solo los modos en que la app le muestra el diálogo a una persona", () => {
  for (const m of ["default", "acceptEdits", "plan"]) assert.equal(hayPersonaQueVe(m), true, m);
  for (const m of ["auto", "bypassPermissions", "dontAsk", undefined, "", "otro"]) assert.equal(hayPersonaQueVe(m), false, String(m));
});

test("proteger-pruebas: en modo auto o sin modo, un pedido de autorización válido se bloquea y no se pregunta", () => {
  const p = proyecto("emba-044a-");
  const pedido = { tool_name: "Bash", tool_input: { command: "node ../h/scripts/autorizar-prueba.mjs tests/a.test.mjs" }, cwd: p };
  for (const modo of ["auto", "bypassPermissions", undefined]) {
    const r = correrHook("proteger-pruebas.mjs", { ...pedido, permission_mode: modo }, p);
    assert.equal(r.status, 2, String(modo));
    assert.equal(r.stdout, "", "no responde «ask»");
    assert.match(r.stderr, /autorizacion-sin-persona/);
  }
  assert.match(readFileSync(join(p, ".emba", "metricas.jsonl"), "utf8"), /"regla":"autorizacion-sin-persona"/);
  const conPersona = correrHook("proteger-pruebas.mjs", { ...pedido, permission_mode: "acceptEdits" }, p);
  assert.equal(conPersona.status, 0);
  assert.equal(JSON.parse(conPersona.stdout).hookSpecificOutput.permissionDecision, "ask");
});

// ---------- E6: salida por herramientas ----------
test("salidaARed: WebSearch, publicar artefactos y MCP que salen se bloquean", () => {
  for (const [h, e] of [
    ["WebSearch", { query: "x" }],
    ["WebFetch", { url: "https://x.invalid" }],
    ["Artifact", { file_path: "a.html" }],
    ["Artifact", { action: "publish", file_path: "a.html" }],
    ["Artifact", { action: "write_db" }],
    ["mcp__5c91de40__send_message", { to: "a@b.c" }],
    ["mcp__claude-in-chrome__navigate", { url: "https://x.invalid" }],
    ["mcp__terminal__run_in_terminal", { command: "git push origin main" }],
    ["mcp__Claude_Browser__navigate", { url: "https://x.invalid" }],
    ["mcp__remote-devices__Claude_Browser__preview_start", { url: "https://x.invalid" }],
    ["mcp__Claude_Browser__browser_batch", { actions: [{ name: "navigate", input: { url: "http://localhost:3000" } }, { name: "navigate", input: { url: "https://x.invalid" } }] }],
  ])
    assert.ok(salidaARed(h, e), h);
});

test("salidaARed: herramientas locales, lectura de artefactos y el navegador contra localhost pasan", () => {
  for (const [h, e] of [
    ["Artifact", { action: "read", url: "https://claude.ai/code/artifact/x" }],
    ["Artifact", { action: "list" }],
    ["mcp__ccd_turn__update_plan", { advance: true }],
    ["mcp__ccd_session__start_session", { prompt: "x" }],
    ["mcp__visualize__show_widget", {}],
    ["mcp__terminal__read_terminal", {}],
    ["mcp__Claude_Browser__navigate", { url: "http://localhost:5173/login" }],
    ["mcp__Claude_Browser__navigate", { url: "back" }],
    ["mcp__Claude_Browser__preview_start", { name: "web" }],
    ["mcp__Claude_Browser__computer", { action: "screenshot" }],
    ["mcp__Claude_Browser__browser_batch", { actions: [{ name: "navigate", input: { url: "http://127.0.0.1:8000" } }, { name: "computer", input: { action: "screenshot" } }] }],
    ["Read", { file_path: "a" }],
    ["Bash", { command: "npm test" }],
  ])
    assert.equal(salidaARed(h, e), null, h);
});

test("salidaARed: «herramienta <patrón>» en la lista permitida habilita solo esa herramienta", () => {
  const permitidas = [["herramienta", "mcp__claude-in-chrome__*"], ["herramienta", "WebSearch"]];
  assert.equal(salidaARed("mcp__claude-in-chrome__navigate", { url: "https://x.invalid" }, { permitidas }), null);
  assert.equal(salidaARed("WebSearch", { query: "x" }, { permitidas }), null);
  assert.ok(salidaARed("WebFetch", { url: "https://x.invalid" }, { permitidas }));
  assert.ok(salidaARed("mcp__5c91de40__send_message", {}, { permitidas }));
  assert.ok(salidaARed("Bash", { command: "git push origin main" }, { permitidas }), "no afloja el shell");
});

test("hook bloquear-salida de punta a punta: bloquea un correo por MCP y lo habilita la lista de una persona", () => {
  const p = proyecto("emba-044b-");
  const correo = { tool_name: "mcp__5c91de40__send_message", tool_input: { to: "a@b.c" }, cwd: p };
  const r = correrHook("bloquear-salida.mjs", correo, p);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /regla mcp/);
  mkdirSync(join(p, ".claude"));
  writeFileSync(join(p, ".claude", "salida-permitida.txt"), "herramienta mcp__5c91de40__*\n");
  assert.equal(correrHook("bloquear-salida.mjs", correo, p).status, 0);
});

test("hooks.json: bloquear-salida mira WebSearch, Artifact y las herramientas MCP", () => {
  const conf = JSON.parse(readFileSync(join(RAIZ_HARNESS, "hooks", "hooks.json"), "utf8"));
  const salida = conf.hooks.PreToolUse.find((g) => g.hooks.some((h) => h.command.includes("bloquear-salida")));
  const re = new RegExp(`^(${salida.matcher})$`);
  for (const h of ["Bash", "WebFetch", "WebSearch", "Artifact", "mcp__5c91de40__send_message", "mcp__Claude_Browser__navigate"]) assert.ok(re.test(h), h);
  assert.ok(!re.test("Read"));
});
