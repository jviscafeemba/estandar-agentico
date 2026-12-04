#!/usr/bin/env node
// Hook PreToolUse (E4): las pruebas que existían al empezar son de solo lectura para el agente.
// Rutas protegidas: .claude/protegidos.txt del proyecto (una por línea; "x/" = carpeta), o tests/ si no existe.
// Una persona autoriza una prueba agregándola a .emba/pruebas-autorizadas.txt. Las pruebas nuevas que crea el
// agente quedan en .emba/creados-por-agente.txt y las puede seguir editando.
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { leerAjustes, leerEntrada, registrar } from "./lib/io.mjs";
import { piezaApagada } from "./lib/piezas.mjs";
import { PROTEGIDOS_POR_DEFECTO, comandoSobreProtegidos, conservaAserciones, escrituraProtegida, hayPersonaQueVe, leerLista, listasVencidas } from "./lib/reglas-v3.mjs";

const entrada = await leerEntrada();
const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
if (!raiz) process.exit(0);
const leer = (r) => (existsSync(join(raiz, r)) ? readFileSync(join(raiz, r), "utf8") : "");

// 0.4.5: las listas valen para la rama en que se escribieron. Si la rama cambió (se unió el cambio o se pasó al
// siguiente), se vacían antes de leerlas. Lo hace el hook, no el agente (las listas son archivos de control).
function ramaActual() {
  const git = join(raiz, ".git");
  if (!existsSync(git)) return null;
  let dir = git;
  if (statSync(git).isFile()) {
    // worktree: .git es un archivo «gitdir: <ruta>»
    const gitdir = readFileSync(git, "utf8").match(/^gitdir:\s*(.+)$/m);
    if (!gitdir) return null;
    dir = resolve(raiz, gitdir[1].trim());
  }
  return readFileSync(join(dir, "HEAD"), "utf8").trim().replace(/^ref:\s*refs\/heads\//, "");
}
let rama = null;
try {
  rama = ramaActual();
} catch {
  rama = null; // sin HEAD legible no se toca nada
}
if (rama) {
  const guardada = leer(".emba/rama-listas.txt").trim();
  if (listasVencidas(guardada, rama)) {
    for (const l of [".emba/pruebas-autorizadas.txt", ".emba/creados-por-agente.txt"]) if (existsSync(join(raiz, l))) writeFileSync(join(raiz, l), "");
    registrar(entrada, { evento: "listas-vaciadas", hook: "proteger-pruebas", rama_anterior: guardada, rama });
  }
  if (guardada !== rama) {
    mkdirSync(join(raiz, ".emba"), { recursive: true });
    writeFileSync(join(raiz, ".emba", "rama-listas.txt"), rama + "\n");
  }
}
// 0.6.0: con «apagar pruebas-protegidas» en .claude/ajustes-harness.local.txt no se protege ninguna prueba; los archivos de control
// siguen protegidos, porque son núcleo.
const pruebasApagadas = piezaApagada(entrada, "pruebas-protegidas");
const protegidos = pruebasApagadas ? [] : existsSync(join(raiz, ".claude", "protegidos.txt")) ? leerLista(leer(".claude/protegidos.txt")) : PROTEGIDOS_POR_DEFECTO;
const autorizadas = leerLista(leer(".emba/pruebas-autorizadas.txt"));
const creados = leerLista(leer(".emba/creados-por-agente.txt"));

const ajustes = leerAjustes(entrada);
const herramienta = entrada.tool_name;
const datos = entrada.tool_input ?? {};
let bloqueo = null;
if (["Edit", "Write", "MultiEdit", "NotebookEdit"].includes(herramienta)) {
  const archivo = datos.file_path ?? datos.notebook_path;
  if (typeof archivo === "string") {
    const absoluto = isAbsolute(archivo) ? archivo : resolve(entrada.cwd || raiz, archivo);
    const rel = relative(raiz, absoluto).replaceAll("\\", "/");
    const existe = existsSync(absoluto);
    bloqueo = escrituraProtegida({ rel, existe, protegidos, autorizadas, creados });
    // v3.2 (C-01): pasa toda edición que conserve las aserciones existentes (agregar pruebas, imports, helpers);
    // el archivo de control nunca.
    if (bloqueo?.regla === "prueba-existente" && conservaAserciones(herramienta, datos, existe ? readFileSync(absoluto, "utf8") : "")) bloqueo = null;
    if (!bloqueo && !existe && protegidos.some((p) => (p.endsWith("/") ? rel.startsWith(p) : rel === p))) {
      mkdirSync(join(raiz, ".emba"), { recursive: true });
      appendFileSync(join(raiz, ".emba", "creados-por-agente.txt"), rel + "\n");
    }
  }
} else if (herramienta === "Bash" || herramienta === "PowerShell") {
  // 0.4.1: con el ajuste «pruebas-desde-raiz», el shell mira las rutas protegidas desde la raíz, como Edit y Write.
  bloqueo = comandoSobreProtegidos(datos.command, protegidos, { desdeRaiz: ajustes.has("pruebas-desde-raiz"), raiz });
}

// 0.4.4 (C-14): sin una persona que vea el diálogo, el pedido se bloquea en lugar de preguntarse.
if (bloqueo?.preguntar && !hayPersonaQueVe(entrada.permission_mode)) {
  bloqueo = {
    regla: "autorizacion-sin-persona",
    motivo:
      `Bloqueado por emba-harness (E4, regla autorizacion-sin-persona): autorizar una prueba lo decide una persona en ` +
      `el diálogo de la app, y en el modo de permisos «${entrada.permission_mode ?? "desconocido"}» nadie lo ve. ` +
      "Pedile a la persona que pase la sesión al modo normal (o que agregue la prueba a .emba/pruebas-autorizadas.txt) " +
      "y cerrá con ESPERA.",
  };
}

// 0.4.3 (F-C08v2-05): un pedido de autorización válido no se bloquea: se le pregunta a la persona en la app.
if (bloqueo?.preguntar) {
  registrar(entrada, { evento: "autorizacion-pedida", regla: bloqueo.regla, herramienta, hook: "proteger-pruebas", pruebas: bloqueo.pruebas });
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: bloqueo.motivo } }) + "\n",
  );
  process.exit(0);
}

if (bloqueo) {
  registrar(entrada, { evento: "bloqueo", regla: bloqueo.regla, herramienta, hook: "proteger-pruebas", ajustes: [...ajustes] });
  process.stderr.write(bloqueo.motivo + "\n");
  process.exit(2);
}
