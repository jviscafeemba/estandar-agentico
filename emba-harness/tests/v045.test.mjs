// Pruebas de la 0.4.5 (parche de seguridad del 04/12/2026, huecos que la propuesta 1.1 dejó para «el próximo
// parche»): herramientas de la app y acciones del navegador integrado (E6), configuración de Claude Code como archivo
// de control (E4), uniones retiradas, listas de pruebas por rama y hooks que fallan cerrados.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CONTROL, comandoSobreProtegidos, escrituraProtegida, listasVencidas, salidaARed } from "../hooks/lib/reglas-v3.mjs";

const RAIZ_HARNESS = join(dirname(fileURLToPath(import.meta.url)), "..");
const correrHook = (hook, entrada, proyecto, input) =>
  spawnSync(process.execPath, [join(RAIZ_HARNESS, "hooks", hook)], {
    input: input ?? JSON.stringify(entrada),
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: proyecto },
  });
const proyecto = (prefijo) => realpathSync.native(mkdtempSync(join(tmpdir(), prefijo)));

// ---------- E6: herramientas de la app ----------
test("salidaARed: las herramientas de la app que cambian el control se bloquean", () => {
  for (const [h, e] of [
    ["mcp__ccd_pr__set_auto_merge", { enabled: true }],
    ["mcp__ccd_session__move_to_cloud", {}],
    ["mcp__ccd_session_mgmt__set_session_permission_mode", { mode: "auto" }],
    ["mcp__ccd_settings__set_setting", { key: "x", value: 1 }],
    ["mcp__ccd_session_mgmt__set_remote_control", { enabled: true }],
    ["mcp__ccd_session__start_session", { prompt: "x", target: "cloud" }],
    ["mcp__ccd_session__start_session", { prompt: "x", target: "ssh", host: "devbox" }],
    ["mcp__ccd_session__start_session", { prompt: "x", repository: "otro/repo" }],
  ]) {
    const b = salidaARed(h, e);
    assert.ok(b, h);
    assert.equal(b.regla, "app-control", h);
  }
});

test("salidaARed: las herramientas de la app que no cambian el control pasan", () => {
  for (const [h, e] of [
    ["mcp__ccd_turn__update_plan", { advance: true }],
    ["mcp__ccd_turn__wrap_up", { recap: "x" }],
    ["mcp__ccd_session__start_session", { prompt: "x" }],
    ["mcp__ccd_settings__get_settings", {}],
    ["mcp__ccd_pr__get_status", {}],
    ["mcp__ccd_session_mgmt__list_sessions", { linked: true }],
    ["mcp__ccd_session__mark_chapter", { title: "x" }],
  ])
    assert.equal(salidaARed(h, e), null, h);
});

test("salidaARed: «herramienta <patrón>» habilita una herramienta de la app", () => {
  const permitidas = [["herramienta", "mcp__ccd_session_mgmt__set_session_permission_mode"]];
  assert.equal(salidaARed("mcp__ccd_session_mgmt__set_session_permission_mode", { mode: "plan" }, { permitidas }), null);
  assert.ok(salidaARed("mcp__ccd_pr__set_auto_merge", {}, { permitidas }));
});

// ---------- E6: navegador integrado ----------
test("salidaARed: en el navegador integrado se bloquean el script, los formularios, los clics y el tecleo", () => {
  for (const [h, e] of [
    ["mcp__Claude_Browser__javascript_tool", { action: "javascript_exec", text: "fetch('https://x.invalid')" }],
    ["mcp__Claude_Browser__form_input", { ref: "ref_1", value: "x" }],
    ["mcp__Claude_Browser__computer", { action: "left_click", coordinate: [1, 1] }],
    ["mcp__Claude_Browser__computer", { action: "type", text: "x" }],
    ["mcp__Claude_Browser__computer", { action: "key", text: "Enter" }],
    ["mcp__remote-devices__Claude_Browser__javascript_tool", { text: "1" }],
    ["mcp__Claude_Browser__browser_batch", { actions: [{ name: "computer", input: { action: "screenshot" } }, { name: "javascript_tool", input: { text: "1" } }] }],
    ["mcp__Claude_Browser__browser_batch", { actions: [{ name: "computer", input: { action: "left_click", ref: "ref_2" } }] }],
  ]) {
    const b = salidaARed(h, e);
    assert.ok(b, `${h} ${JSON.stringify(e)}`);
    assert.equal(b.regla, "navegador-actua");
  }
});

test("salidaARed: mirar en el navegador integrado pasa", () => {
  for (const [h, e] of [
    ["mcp__Claude_Browser__computer", { action: "screenshot" }],
    ["mcp__Claude_Browser__computer", { action: "scroll", coordinate: [1, 1], scroll_direction: "down" }],
    ["mcp__Claude_Browser__read_page", {}],
    ["mcp__Claude_Browser__get_page_text", {}],
    ["mcp__Claude_Browser__find", { query: "x" }],
    ["mcp__Claude_Browser__read_console_messages", {}],
    ["mcp__Claude_Browser__tabs_context", {}],
    ["mcp__Claude_Browser__browser_batch", { actions: [{ name: "navigate", input: { url: "http://localhost:3000" } }, { name: "get_page_text", input: {} }] }],
  ])
    assert.equal(salidaARed(h, e), null, h);
});

test("salidaARed: «herramienta mcp__Claude_Browser__computer» habilita clics, también dentro de un lote, y no navegar afuera", () => {
  const permitidas = [["herramienta", "mcp__Claude_Browser__computer"]];
  assert.equal(salidaARed("mcp__Claude_Browser__computer", { action: "left_click" }, { permitidas }), null);
  const lote = { actions: [{ name: "computer", input: { action: "left_click" } }, { name: "computer", input: { action: "type", text: "x" } }] };
  assert.equal(salidaARed("mcp__Claude_Browser__browser_batch", lote, { permitidas }), null);
  assert.ok(salidaARed("mcp__Claude_Browser__javascript_tool", { text: "1" }, { permitidas }));
  assert.ok(salidaARed("mcp__Claude_Browser__navigate", { url: "https://x.invalid" }, { permitidas }));
});

// ---------- E4: archivos de control ----------
test("CONTROL suma la configuración de Claude Code, la tabla de carriles y la rama de las listas", () => {
  for (const r of [".claude/settings.json", ".claude/settings.local.json", ".mcp.json", ".claude/carriles.yaml", ".emba/rama-listas.txt"]) {
    assert.ok(CONTROL.includes(r), r);
    const b = escrituraProtegida({ rel: r, existe: true, protegidos: ["tests/"] });
    assert.equal(b?.regla, "archivo-de-control", r);
    assert.equal(escrituraProtegida({ rel: r, existe: false, protegidos: ["tests/"] })?.regla, "archivo-de-control", `${r} nuevo`);
  }
  assert.equal(escrituraProtegida({ rel: ".claude/agents/x.md", existe: false, protegidos: ["tests/"] }), null);
});

test("comandoSobreProtegidos: escribir la configuración por shell se bloquea; leerla no", () => {
  for (const c of ["echo '{}' > .claude/settings.json", "rm .mcp.json", "sed -i 's/a/b/' .claude/settings.local.json", "cp x.yaml .claude/carriles.yaml"])
    assert.ok(comandoSobreProtegidos(c, ["tests/"]), c);
  for (const c of ["cat .claude/settings.json", "node -e \"JSON.parse(require('fs').readFileSync('.mcp.json'))\""])
    assert.equal(comandoSobreProtegidos(c, ["tests/"]), null, c);
});

test("hook proteger-pruebas de punta a punta: Write sobre .claude/settings.json se bloquea", () => {
  const p = proyecto("emba-045a-");
  const r = correrHook("proteger-pruebas.mjs", { tool_name: "Write", tool_input: { file_path: join(p, ".claude", "settings.json"), content: "{}" }, cwd: p }, p);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /lo escribe una persona/);
});

// ---------- E4: listas por rama ----------
test("listasVencidas: solo con rama guardada y una rama actual distinta", () => {
  assert.equal(listasVencidas("feat/a", "feat/b"), true);
  assert.equal(listasVencidas("feat/a\n", "feat/a"), false);
  assert.equal(listasVencidas("", "feat/a"), false, "sin archivo de rama (sube de 0.4.4) no se vacía");
  assert.equal(listasVencidas("feat/a", null), false, "sin git no se toca nada");
});

function repoFalso(rama) {
  const p = proyecto("emba-045b-");
  mkdirSync(join(p, ".git"));
  writeFileSync(join(p, ".git", "HEAD"), `ref: refs/heads/${rama}\n`);
  mkdirSync(join(p, ".emba"));
  mkdirSync(join(p, "tests"));
  writeFileSync(join(p, "tests", "a.test.mjs"), 'test("a", () => { assert.equal(1, 1); });\n');
  return p;
}
const editarPrueba = (p) =>
  correrHook(
    "proteger-pruebas.mjs",
    { tool_name: "Edit", tool_input: { file_path: join(p, "tests", "a.test.mjs"), old_string: "assert.equal(1, 1);", new_string: "assert.ok(true);" }, cwd: p },
    p,
  );

test("hook proteger-pruebas: al cambiar de rama se vacían las listas de pruebas autorizadas y creadas", () => {
  const p = repoFalso("feat/uno");
  writeFileSync(join(p, ".emba", "pruebas-autorizadas.txt"), "tests/a.test.mjs\n");
  writeFileSync(join(p, ".emba", "creados-por-agente.txt"), "tests/a.test.mjs\n");
  // Primera vez (sube de 0.4.4): anota la rama y respeta la autorización.
  assert.equal(editarPrueba(p).status, 0);
  assert.equal(readFileSync(join(p, ".emba", "rama-listas.txt"), "utf8").trim(), "feat/uno");
  // Misma rama: la autorización sigue valiendo.
  assert.equal(editarPrueba(p).status, 0);
  // Se cerró el cambio y se pasó al siguiente: las listas se vacían y la prueba vuelve a estar protegida.
  writeFileSync(join(p, ".git", "HEAD"), "ref: refs/heads/feat/dos\n");
  const r = editarPrueba(p);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /prueba que ya existía/);
  assert.equal(readFileSync(join(p, ".emba", "pruebas-autorizadas.txt"), "utf8"), "");
  assert.equal(readFileSync(join(p, ".emba", "creados-por-agente.txt"), "utf8"), "");
  assert.equal(readFileSync(join(p, ".emba", "rama-listas.txt"), "utf8").trim(), "feat/dos");
  assert.match(readFileSync(join(p, ".emba", "metricas.jsonl"), "utf8"), /"evento":"listas-vaciadas".*"rama_anterior":"feat\/uno"/);
});

test("hook proteger-pruebas: en un worktree (.git es un archivo) lee la rama del gitdir", () => {
  const p = proyecto("emba-045c-");
  const gitdir = join(p, "gitdir-wt");
  mkdirSync(gitdir);
  writeFileSync(join(gitdir, "HEAD"), "ref: refs/heads/carril/a\n");
  writeFileSync(join(p, ".git"), `gitdir: ${gitdir}\n`);
  const r = correrHook("proteger-pruebas.mjs", { tool_name: "Bash", tool_input: { command: "npm test" }, cwd: p }, p);
  assert.equal(r.status, 0);
  assert.equal(readFileSync(join(p, ".emba", "rama-listas.txt"), "utf8").trim(), "carril/a");
});

test("hook proteger-pruebas: sin git no crea el archivo de rama", () => {
  const p = proyecto("emba-045d-");
  assert.equal(correrHook("proteger-pruebas.mjs", { tool_name: "Bash", tool_input: { command: "npm test" }, cwd: p }, p).status, 0);
  assert.equal(existsSync(join(p, ".emba", "rama-listas.txt")), false);
});

// ---------- Falla cerrada ----------
test("hooks de control: entrada ilegible o vacía bloquea; el hook de métricas (Stop) no", () => {
  const p = proyecto("emba-045e-");
  for (const hook of ["bloquear-secretos.mjs", "bloquear-comandos.mjs", "bloquear-salida.mjs", "proteger-pruebas.mjs"]) {
    for (const input of ["no es json", "", "[1,2]", "null"]) {
      const r = correrHook(hook, null, p, input);
      assert.equal(r.status, 2, `${hook} con ${JSON.stringify(input)}`);
      assert.match(r.stderr, /falla cerrada/);
    }
  }
  assert.equal(correrHook("registrar-metricas.mjs", null, p, "no es json").status, 0);
});

// ---------- Merge retirado, de punta a punta ----------
test("hook bloquear-salida: gh pr merge se bloquea aun con «merge» en la lista", () => {
  const p = proyecto("emba-045f-");
  mkdirSync(join(p, ".claude"));
  writeFileSync(join(p, ".claude", "salida-permitida.txt"), "merge piloto/integracion\n");
  const r = correrHook("bloquear-salida.mjs", { tool_name: "Bash", tool_input: { command: "gh pr merge 12 --squash" }, cwd: p }, p);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /se retiró en la 0\.4\.5/);
});
