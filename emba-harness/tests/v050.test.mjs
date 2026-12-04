// Pruebas de la 0.5.0 (04/12/2026): perfiles guiado y autónomo, piezas que se apagan a mano, skills del flujo por
// perfil y el check de revisión formal (decisiones 3 a 7 de la 1.1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { APAGABLES, NUCLEO, evaluarApagado, habilidadDelFlujo, leerPerfil } from "../hooks/lib/perfil.mjs";
import { evaluar, piezasApagadas } from "../plantillas/revision-formal.mjs";

const RAIZ_HARNESS = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAIZ_REPO = join(RAIZ_HARNESS, "..");
const HOOKS = join(RAIZ_HARNESS, "hooks");
const correr = (hook, entrada, proyecto, perfil) => {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: proyecto };
  delete env.EMBA_PERFIL;
  delete env.EMBA_CARRIL;
  if (perfil) env.EMBA_PERFIL = perfil;
  return spawnSync(process.execPath, [join(HOOKS, hook)], { input: JSON.stringify(entrada), encoding: "utf8", env });
};
const proyectoCon = (ajustes) => {
  const p = realpathSync.native(mkdtempSync(join(tmpdir(), "emba-050-")));
  mkdirSync(join(p, ".claude"));
  if (ajustes) writeFileSync(join(p, ".claude", "ajustes-harness.txt"), ajustes);
  return p;
};

// ---------- perfil ----------
test("perfil: sin variable o con un valor desconocido es guiado", () => {
  assert.equal(leerPerfil({}), "guiado");
  assert.equal(leerPerfil({ EMBA_PERFIL: "libre" }), "guiado");
  assert.equal(leerPerfil({ EMBA_PERFIL: "autonomo" }), "autonomo");
  assert.equal(leerPerfil({ EMBA_PERFIL: " Autónomo " }), "autonomo");
});

test("apagar: solo el autónomo apaga, y nunca el núcleo", () => {
  const texto = "apagar carriles\napagar secretos\napagar inventada\n# apagar metricas\napagar   metricas  # comentario";
  assert.deepEqual(evaluarApagado(texto, "autonomo").apagadas, ["carriles", "metricas"]);
  assert.deepEqual(evaluarApagado(texto, "autonomo").ignoradas.map((i) => i.pieza), ["secretos", "inventada"]);
  assert.deepEqual(evaluarApagado(texto, "guiado").apagadas, []);
  assert.equal(evaluarApagado(texto, "guiado").ignoradas.length, 4);
  for (const p of NUCLEO) assert.ok(!APAGABLES.includes(p), p);
});

test("skills del flujo: se reconocen con y sin prefijo del plugin", () => {
  assert.equal(habilidadDelFlujo("emba-harness:proponer-cambio"), "proponer-cambio");
  assert.equal(habilidadDelFlujo("/revisar"), "revisar");
  assert.equal(habilidadDelFlujo("verificar"), null);
});

// ---------- hooks de punta a punta ----------
test("habilidades: guiado pregunta, autónomo pasa, guiado sin persona bloquea", () => {
  const p = proyectoCon();
  const entrada = (modo) => ({ tool_name: "Skill", tool_input: { skill: "emba-harness:revisar" }, permission_mode: modo, cwd: p });
  const guiado = correr("habilidades.mjs", entrada("default"), p);
  assert.equal(guiado.status, 0);
  assert.equal(JSON.parse(guiado.stdout).hookSpecificOutput.permissionDecision, "ask");
  const autonomo = correr("habilidades.mjs", entrada("auto"), p, "autonomo");
  assert.equal(autonomo.status, 0);
  assert.equal(autonomo.stdout, "");
  assert.equal(correr("habilidades.mjs", entrada("auto"), p).status, 2);
  assert.equal(correr("habilidades.mjs", { ...entrada("default"), tool_input: { skill: "verificar" } }, p).stdout, "");
});

test("pruebas-protegidas apagada: el autónomo edita pruebas; los archivos de control siguen bloqueados", () => {
  const p = proyectoCon("apagar pruebas-protegidas\n");
  mkdirSync(join(p, "tests"));
  writeFileSync(join(p, "tests", "a.test.mjs"), "assert.equal(1, 1);\n");
  const borrar = { tool_name: "Bash", tool_input: { command: "rm tests/a.test.mjs" }, cwd: p, permission_mode: "default" };
  assert.equal(correr("proteger-pruebas.mjs", borrar, p, "autonomo").status, 0);
  assert.equal(correr("proteger-pruebas.mjs", borrar, p, "guiado").status, 2, "el guiado no apaga");
  const control = { tool_name: "Write", tool_input: { file_path: join(p, ".claude", "ajustes-harness.txt"), content: "" }, cwd: p };
  assert.equal(correr("proteger-pruebas.mjs", control, p, "autonomo").status, 2);
});

test("núcleo: «apagar secretos» no apaga bloquear-secretos", () => {
  const p = proyectoCon("apagar secretos\n");
  const r = correr("bloquear-secretos.mjs", { tool_name: "Read", tool_input: { file_path: join(p, ".env") }, cwd: p }, p, "autonomo");
  assert.equal(r.status, 2);
});

test("métricas apagada: el Stop no registra el turno", () => {
  const p = proyectoCon("apagar metricas\n");
  correr("registrar-metricas.mjs", { session_id: "s", cwd: p }, p, "autonomo");
  assert.ok(!existsSync(join(p, ".emba", "metricas.jsonl")));
  correr("registrar-metricas.mjs", { session_id: "s", cwd: p }, p, "guiado");
  assert.ok(existsSync(join(p, ".emba", "metricas.jsonl")));
});

test("inicio de sesión: dice el perfil, las piezas apagadas y las líneas ignoradas", () => {
  const p = proyectoCon("apagar carriles\napagar comandos-peligrosos\n");
  const r = correr("perfil-sesion.mjs", { session_id: "s", cwd: p }, p, "autonomo");
  assert.equal(r.status, 0);
  const contexto = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.match(contexto, /perfil «autonomo»/);
  assert.match(contexto, /apagadas.*carriles/);
  assert.match(contexto, /ignorada «apagar comandos-peligrosos»: es parte del núcleo/);
});

test("hooks.json: habilidades falla cerrado sobre Skill y el inicio de sesión no bloquea", () => {
  const conf = JSON.parse(readFileSync(join(HOOKS, "hooks.json"), "utf8"));
  const skill = conf.hooks.PreToolUse.find((g) => g.matcher === "Skill");
  assert.equal(skill.hooks[0].onFailure, "block");
  assert.match(conf.hooks.SessionStart[0].hooks[0].command, /perfil-sesion\.mjs/);
});

test("skills del flujo: el agente las puede lanzar (sin disable-model-invocation)", () => {
  for (const s of ["proponer-cambio", "revisar", "cerrar-fase", "nuevo-proyecto"])
    assert.doesNotMatch(readFileSync(join(RAIZ_HARNESS, "skills", s, "SKILL.md"), "utf8"), /disable-model-invocation/, s);
});

// ---------- políticas ----------
test("políticas: guiado prohíbe el modo automático, autónomo no; las dos prohíben el modo sin permisos", () => {
  const leer = (perfil) => JSON.parse(readFileSync(join(RAIZ_REPO, "politica", perfil, "managed-settings.json"), "utf8"));
  const g = leer("guiado");
  const a = leer("autonomo");
  assert.equal(g.env.EMBA_PERFIL, "guiado");
  assert.equal(a.env.EMBA_PERFIL, "autonomo");
  assert.equal(g.disableAutoMode, "disable");
  assert.equal(a.disableAutoMode, undefined);
  assert.equal(a.permissions.disableAutoMode, undefined);
  for (const x of [g, a]) assert.equal(x.permissions.disableBypassPermissionsMode, "disable");
  assert.deepEqual(a.permissions.deny, g.permissions.deny);
});

// ---------- check de revisión formal ----------
const persona = (login, state) => ({ user: { login, type: "User" }, state });
test("revisión formal: tamaño chico pasa sin revisión", () => {
  assert.ok(evaluar({ etiquetas: ["tamaño-3"], autor: "agente-emba" }).ok);
});

test("revisión formal: tamaño-8, riesgo o urgencia piden la aprobación de otra persona", () => {
  for (const e of [["tamaño-8"], ["tamaño-5", "riesgo"], ["tamaño-1", "urgencia"], ["tamaño-13"]]) {
    assert.equal(evaluar({ etiquetas: e, autor: "agente-emba" }).ok, false, e.join());
    assert.ok(evaluar({ etiquetas: e, autor: "agente-emba", reviews: [persona("dev", "APPROVED")] }).ok, e.join());
  }
});

test("revisión formal: no cuentan el autor, los bots ni una aprobación que después pidió cambios", () => {
  const e = ["tamaño-8"];
  assert.equal(evaluar({ etiquetas: e, autor: "dev", reviews: [persona("dev", "APPROVED")] }).ok, false);
  assert.equal(evaluar({ etiquetas: e, autor: "a", reviews: [{ user: { login: "bot", type: "Bot" }, state: "APPROVED" }] }).ok, false);
  assert.equal(evaluar({ etiquetas: e, autor: "a", reviews: [persona("dev", "APPROVED"), persona("dev", "CHANGES_REQUESTED")] }).ok, false);
  assert.ok(evaluar({ etiquetas: e, autor: "a", reviews: [persona("dev", "APPROVED"), persona("dev", "COMMENTED")] }).ok);
});

test("revisión formal: riesgo pide tamaño 5 o más; un solo tamaño y de la serie", () => {
  assert.match(evaluar({ etiquetas: ["tamaño-2", "riesgo"], autor: "a", reviews: [persona("d", "APPROVED")] }).errores.join(), /5 como mínimo/);
  assert.match(evaluar({ etiquetas: ["tamaño-2", "tamaño-3"], autor: "a" }).errores.join(), /una sola/);
  assert.match(evaluar({ etiquetas: ["tamaño-4"], autor: "a" }).errores.join(), /no existe/);
});

test("revisión formal: lee las piezas apagadas para el resumen del check", () => {
  assert.deepEqual(piezasApagadas("pruebas-desde-raiz\napagar carriles\n# apagar metricas\n"), ["carriles"]);
});
