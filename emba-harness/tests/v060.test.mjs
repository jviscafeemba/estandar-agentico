// Pruebas de la 0.6.0 (04/12/2026, método 1.2): un solo perfil con todo encendido, piezas que una persona apaga en su
// máquina (.claude/ajustes-harness.local.txt, fuera de git), el modo automático como pieza apagable, el diálogo de las
// skills del flujo como pieza apagable y sin el check de revisión formal.
// Reemplazan a las de la 0.5.0 (perfiles guiado y autónomo, EMBA_PERFIL, revision-formal).
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ_HARNESS = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAIZ_REPO = join(RAIZ_HARNESS, "..");
const HOOKS = join(RAIZ_HARNESS, "hooks");
const piezas = () => import(pathToFileURL(join(HOOKS, "lib", "piezas.mjs")).href);

const correr = (hook, entrada, proyecto, envExtra = {}) => {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: proyecto, ...envExtra };
  delete env.EMBA_CARRIL;
  if (!("EMBA_PERFIL" in envExtra)) delete env.EMBA_PERFIL;
  return spawnSync(process.execPath, [join(HOOKS, hook)], { input: JSON.stringify(entrada), encoding: "utf8", env });
};
// local: .claude/ajustes-harness.local.txt (no va a git). versionado: .claude/ajustes-harness.txt.
const proyectoCon = ({ local, versionado } = {}) => {
  const p = realpathSync.native(mkdtempSync(join(tmpdir(), "emba-060-")));
  mkdirSync(join(p, ".claude"));
  if (local !== undefined) writeFileSync(join(p, ".claude", "ajustes-harness.local.txt"), local);
  if (versionado !== undefined) writeFileSync(join(p, ".claude", "ajustes-harness.txt"), versionado);
  return p;
};

// ---------- la lógica de piezas ----------
test("piezas: sin archivo local todo está encendido", async () => {
  const { evaluarApagado } = await piezas();
  assert.deepEqual(evaluarApagado("", ""), { apagadas: [], ignoradas: [] });
});

test("piezas: el archivo local apaga piezas no críticas, nunca el núcleo", async () => {
  const { evaluarApagado } = await piezas();
  const local = "apagar carriles\napagar secretos\napagar inventada\n# apagar metricas\napagar   metricas  # comentario";
  const r = evaluarApagado(local, "");
  assert.deepEqual(r.apagadas, ["carriles", "metricas"]);
  assert.deepEqual(r.ignoradas.map((i) => i.pieza), ["secretos", "inventada"]);
  assert.match(r.ignoradas[0].motivo, /núcleo/);
});

test("piezas: un «apagar» en el archivo versionado se ignora con aviso", async () => {
  const { evaluarApagado } = await piezas();
  const r = evaluarApagado("", "pruebas-desde-raiz\napagar carriles\n");
  assert.deepEqual(r.apagadas, []);
  assert.equal(r.ignoradas.length, 1);
  assert.equal(r.ignoradas[0].pieza, "carriles");
  assert.match(r.ignoradas[0].motivo, /ajustes-harness\.local\.txt/);
});

test("piezas: el núcleo es el de la 1.2 (sin revision-formal) y el modo automático y el diálogo se apagan", async () => {
  const { NUCLEO, APAGABLES } = await piezas();
  assert.deepEqual(NUCLEO, ["secretos", "comandos-peligrosos", "salida-de-la-maquina", "archivos-de-control", "modo-sin-permisos", "aprobacion-para-unir"]);
  for (const p of ["modo-automatico", "dialogo-habilidades", "pruebas-protegidas", "revision-por-agente", "chequeos-ocultos", "diseno-y-mirada", "carriles", "metricas", "lecciones"])
    assert.ok(APAGABLES.includes(p), p);
  for (const p of NUCLEO) assert.ok(!APAGABLES.includes(p), p);
  assert.ok(!APAGABLES.includes("revision-formal"));
});

test("piezas: «revision-formal» ya no es una pieza (la 1.2 quitó el check)", async () => {
  const { evaluarApagado } = await piezas();
  assert.match(evaluarApagado("apagar revision-formal\n", "").ignoradas[0].motivo, /no es una pieza conocida/);
});

test("piezas: las skills del flujo se reconocen con y sin prefijo del plugin", async () => {
  const { habilidadDelFlujo } = await piezas();
  assert.equal(habilidadDelFlujo("emba-harness:proponer-cambio"), "proponer-cambio");
  assert.equal(habilidadDelFlujo("/revisar"), "revisar");
  assert.equal(habilidadDelFlujo("verificar"), null);
});

// ---------- sin perfiles ----------
test("sin perfiles: no existen perfil.mjs ni perfil-sesion.mjs y ningún hook lee EMBA_PERFIL", () => {
  assert.ok(!existsSync(join(HOOKS, "lib", "perfil.mjs")));
  assert.ok(!existsSync(join(HOOKS, "perfil-sesion.mjs")));
  const archivos = [...readdirSync(HOOKS).filter((n) => n.endsWith(".mjs")), ...readdirSync(join(HOOKS, "lib")).map((n) => `lib/${n}`)];
  for (const a of archivos) assert.doesNotMatch(readFileSync(join(HOOKS, a), "utf8"), /EMBA_PERFIL/, a);
});

test("sin perfiles: EMBA_PERFIL=autonomo no apaga nada", () => {
  const p = proyectoCon();
  const r = correr("habilidades.mjs", { tool_name: "Skill", tool_input: { skill: "emba-harness:revisar" }, permission_mode: "default", cwd: p }, p, { EMBA_PERFIL: "autonomo" });
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "ask");
});

// ---------- diálogo de las skills del flujo ----------
test("habilidades: encendido pregunta; sin persona que vea el diálogo bloquea", () => {
  const p = proyectoCon();
  const entrada = (modo) => ({ tool_name: "Skill", tool_input: { skill: "emba-harness:revisar" }, permission_mode: modo, cwd: p });
  const r = correr("habilidades.mjs", entrada("default"), p);
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "ask");
  assert.equal(correr("habilidades.mjs", entrada("auto"), p).status, 2);
  assert.equal(correr("habilidades.mjs", { ...entrada("default"), tool_input: { skill: "verificar" } }, p).stdout, "");
});

test("habilidades: con «apagar dialogo-habilidades» en el archivo local, no pregunta", () => {
  const p = proyectoCon({ local: "apagar dialogo-habilidades\n" });
  const r = correr("habilidades.mjs", { tool_name: "Skill", tool_input: { skill: "emba-harness:revisar" }, permission_mode: "default", cwd: p }, p);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "");
});

test("habilidades: el mismo «apagar» en el archivo versionado no vale", () => {
  const p = proyectoCon({ versionado: "apagar dialogo-habilidades\n" });
  const r = correr("habilidades.mjs", { tool_name: "Skill", tool_input: { skill: "emba-harness:revisar" }, permission_mode: "default", cwd: p }, p);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, "ask");
});

// ---------- modo automático ----------
test("modo automático: encendido por defecto, se bloquea", () => {
  const p = proyectoCon();
  const r = correr("modo-automatico.mjs", { tool_name: "Read", tool_input: { file_path: join(p, "a.txt") }, permission_mode: "auto", cwd: p }, p);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /modo automático/);
  assert.match(r.stderr, /ajustes-harness\.local\.txt/);
});

test("modo automático: en los modos con persona pasa", () => {
  const p = proyectoCon();
  for (const modo of ["default", "acceptEdits", "plan"])
    assert.equal(correr("modo-automatico.mjs", { tool_name: "Read", tool_input: {}, permission_mode: modo, cwd: p }, p).status, 0, modo);
});

test("modo automático: «apagar modo-automatico» en el archivo local lo permite; en el versionado no", () => {
  const entrada = (p) => ({ tool_name: "Bash", tool_input: { command: "ls" }, permission_mode: "auto", cwd: p });
  const local = proyectoCon({ local: "apagar modo-automatico\n" });
  assert.equal(correr("modo-automatico.mjs", entrada(local), local).status, 0);
  const versionado = proyectoCon({ versionado: "apagar modo-automatico\n" });
  assert.equal(correr("modo-automatico.mjs", entrada(versionado), versionado).status, 2);
});

test("modo sin permisos: es núcleo, se bloquea aunque el archivo local lo nombre", () => {
  const p = proyectoCon({ local: "apagar modo-sin-permisos\napagar modo-automatico\n" });
  const r = correr("modo-automatico.mjs", { tool_name: "Read", tool_input: {}, permission_mode: "bypassPermissions", cwd: p }, p);
  assert.equal(r.status, 2);
});

// ---------- otras piezas, de punta a punta ----------
test("pruebas-protegidas apagada en el archivo local: edita pruebas; los archivos de control siguen bloqueados", () => {
  const p = proyectoCon({ local: "apagar pruebas-protegidas\n" });
  mkdirSync(join(p, "tests"));
  writeFileSync(join(p, "tests", "a.test.mjs"), "assert.equal(1, 1);\n");
  const borrar = { tool_name: "Bash", tool_input: { command: "rm tests/a.test.mjs" }, cwd: p, permission_mode: "default" };
  assert.equal(correr("proteger-pruebas.mjs", borrar, p).status, 0);
  for (const control of [".claude/ajustes-harness.txt", ".claude/ajustes-harness.local.txt"]) {
    const w = { tool_name: "Write", tool_input: { file_path: join(p, control), content: "" }, cwd: p };
    assert.equal(correr("proteger-pruebas.mjs", w, p).status, 2, control);
  }
});

test("pruebas-protegidas: un «apagar» en el archivo versionado no la apaga", () => {
  const p = proyectoCon({ versionado: "apagar pruebas-protegidas\n" });
  mkdirSync(join(p, "tests"));
  writeFileSync(join(p, "tests", "a.test.mjs"), "assert.equal(1, 1);\n");
  const borrar = { tool_name: "Bash", tool_input: { command: "rm tests/a.test.mjs" }, cwd: p, permission_mode: "default" };
  assert.equal(correr("proteger-pruebas.mjs", borrar, p).status, 2);
});

test("el agente no escribe el archivo local de piezas, ni por shell", async () => {
  const { CONTROL, comandoSobreProtegidos } = await import(pathToFileURL(join(HOOKS, "lib", "reglas-v3.mjs")).href);
  assert.ok(CONTROL.includes(".claude/ajustes-harness.local.txt"));
  assert.ok(comandoSobreProtegidos("echo apagar carriles >> .claude/ajustes-harness.local.txt", ["tests/"]));
});

test("núcleo: «apagar secretos» en el archivo local no apaga bloquear-secretos", () => {
  const p = proyectoCon({ local: "apagar secretos\n" });
  const r = correr("bloquear-secretos.mjs", { tool_name: "Read", tool_input: { file_path: join(p, ".env") }, cwd: p }, p);
  assert.equal(r.status, 2);
});

test("métricas apagada en el archivo local: el Stop no registra el turno", () => {
  const p = proyectoCon({ local: "apagar metricas\n" });
  correr("registrar-metricas.mjs", { session_id: "s", cwd: p }, p);
  assert.ok(!existsSync(join(p, ".emba", "metricas.jsonl")));
  const q = proyectoCon();
  correr("registrar-metricas.mjs", { session_id: "s", cwd: q }, q);
  assert.ok(existsSync(join(q, ".emba", "metricas.jsonl")));
});

// ---------- inicio de sesión ----------
test("inicio de sesión: sin archivo local dice que todo está encendido", () => {
  const p = proyectoCon();
  const r = correr("piezas-sesion.mjs", { session_id: "s", cwd: p }, p);
  assert.equal(r.status, 0);
  const contexto = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.match(contexto, /todas las piezas encendidas/i);
  assert.doesNotMatch(contexto, /perfil/i);
});

test("inicio de sesión: nombra las piezas apagadas en la máquina y las líneas ignoradas, sin pedir el PR", () => {
  const p = proyectoCon({ local: "apagar carriles\napagar comandos-peligrosos\n", versionado: "apagar metricas\n" });
  const r = correr("piezas-sesion.mjs", { session_id: "s", cwd: p }, p);
  const contexto = JSON.parse(r.stdout).hookSpecificOutput.additionalContext;
  assert.match(contexto, /apagadas.*carriles/);
  assert.match(contexto, /ignorada «apagar comandos-peligrosos»: es parte del núcleo/);
  assert.match(contexto, /ignorada «apagar metricas».*ajustes-harness\.local\.txt/);
  assert.doesNotMatch(contexto, /Piezas apagadas»/);
});

// ---------- hooks.json y onFailure ----------
test("hooks.json: el modo automático se mira en toda herramienta y falla cerrado; el inicio de sesión no bloquea", () => {
  const conf = JSON.parse(readFileSync(join(HOOKS, "hooks.json"), "utf8"));
  const grupo = conf.hooks.PreToolUse.find((g) => g.hooks.some((h) => h.command.includes("modo-automatico.mjs")));
  assert.ok(grupo, "falta el hook modo-automatico");
  assert.equal(grupo.matcher, "*");
  assert.equal(grupo.hooks[0].onFailure, "block");
  const skill = conf.hooks.PreToolUse.find((g) => g.matcher === "Skill");
  assert.equal(skill.hooks[0].onFailure, "block");
  const inicio = conf.hooks.SessionStart.flatMap((g) => g.hooks);
  assert.match(inicio[0].command, /piezas-sesion\.mjs/);
  for (const h of inicio) assert.notEqual(h.onFailure, "block");
});

test("onFailure block: un hook de control que se cae (entrada ilegible) bloquea con salida 2", () => {
  const p = proyectoCon();
  for (const hook of ["modo-automatico.mjs", "habilidades.mjs"]) {
    const r = spawnSync(process.execPath, [join(HOOKS, hook)], { input: "no es json", encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: p } });
    assert.equal(r.status, 2, hook);
  }
});

test("skills del flujo: el agente las puede lanzar (sin disable-model-invocation)", () => {
  for (const s of ["proponer-cambio", "revisar", "cerrar-fase", "nuevo-proyecto"])
    assert.doesNotMatch(readFileSync(join(RAIZ_HARNESS, "skills", s, "SKILL.md"), "utf8"), /disable-model-invocation/, s);
});

// ---------- política única ----------
test("política única: sin perfiles, sin EMBA_PERFIL y sin disableAutoMode; el modo sin permisos sigue prohibido", () => {
  assert.ok(!existsSync(join(RAIZ_REPO, "politica", "guiado")));
  assert.ok(!existsSync(join(RAIZ_REPO, "politica", "autonomo")));
  const pol = JSON.parse(readFileSync(join(RAIZ_REPO, "politica", "managed-settings.json"), "utf8"));
  assert.equal(pol.permissions.disableBypassPermissionsMode, "disable");
  assert.equal(pol.disableAutoMode, undefined);
  assert.equal(pol.permissions.disableAutoMode, undefined);
  assert.equal(pol.env?.EMBA_PERFIL, undefined);
  for (const r of ["Read(**/.env)", "Read(**/secrets/**)", "Edit(**/.claude/ajustes-harness.txt)", "Edit(**/.claude/ajustes-harness.local.txt)", "Edit(**/.claude/settings.json)"])
    assert.ok(pol.permissions.deny.includes(r), r);
  const rutas = pol.strictKnownMarketplaces.map((m) => m.path);
  assert.equal(rutas.length, 2, "el harness y el brain privado");
});

// ---------- sin revision-formal ----------
test("sin revision-formal: no hay plantillas, nuevo-proyecto no lo instala y la norma no lo pide", () => {
  for (const n of ["revision-formal.mjs", "revision-formal.yml"]) assert.ok(!existsSync(join(RAIZ_HARNESS, "plantillas", n)), n);
  assert.doesNotMatch(readFileSync(join(RAIZ_HARNESS, "skills", "nuevo-proyecto", "SKILL.md"), "utf8"), /revision-formal|cuenta de GitHub del agente/);
  const norma = readFileSync(join(RAIZ_REPO, "emba-brain", "estandares", "flujo-de-trabajo.md"), "utf8");
  assert.doesNotMatch(norma, /revision-formal|líder técnico|cuenta del agente|su propia cuenta/i);
  assert.match(norma, /cuenta de GitHub del desarrollador/);
});

// ---------- plantillas ----------
test("plantillas: .gitignore excluye el archivo local de piezas", () => {
  assert.match(readFileSync(join(RAIZ_HARNESS, "plantillas", "gitignore"), "utf8"), /^\.claude\/ajustes-harness\.local\.txt$/m);
});

test("plantillas: settings.json declara el harness y el brain privado como marketplaces", () => {
  const s = JSON.parse(readFileSync(join(RAIZ_HARNESS, "plantillas", "settings.json"), "utf8"));
  assert.ok(s.extraKnownMarketplaces["emba-local"]);
  assert.equal(s.extraKnownMarketplaces["emba-brain"].source.source, "directory");
  assert.match(s.extraKnownMarketplaces["emba-brain"].source.path, /emba-brain/);
  assert.equal(s.enabledPlugins["emba-empresa@emba-brain"], true);
  assert.equal(s.enabledPlugins["emba-empresa@emba-local"], undefined);
  assert.equal(s.enabledPlugins["emba-harness@emba-local"], true);
});
