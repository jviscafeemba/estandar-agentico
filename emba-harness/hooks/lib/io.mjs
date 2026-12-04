// Entrada de los hooks y registro de métricas en <proyecto>/.emba/metricas.jsonl (gitignored).
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ_PLUGIN = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

export function versionHarness() {
  try {
    return JSON.parse(readFileSync(join(RAIZ_PLUGIN, ".claude-plugin", "plugin.json"), "utf8")).version;
  } catch {
    return "desconocida";
  }
}

// 0.4.5: los hooks de control fallan cerrados. Solo la salida 2 bloquea en Claude Code: si el hook no puede leer su
// entrada o se cae con un error, antes dejaba pasar la acción. Ahora bloquea y dice por qué. El hook de métricas
// (Stop) pide { fallaCerrada: false }: en Stop la salida 2 no deja terminar el turno.
function bloquearPorFalla(detalle) {
  try {
    process.stderr.write(
      `Bloqueado por emba-harness (falla cerrada): ${detalle}. Sin poder evaluar la acción, el hook no la deja pasar. ` +
        "Avisale a la persona (puede ser una versión de Claude Code o del harness que no coinciden) y cerrá con ESPERA.\n",
    );
  } finally {
    process.exit(2);
  }
}

export async function leerEntrada({ fallaCerrada = true } = {}) {
  if (fallaCerrada) {
    process.on("uncaughtException", (e) => bloquearPorFalla(`error interno del hook (${e?.message ?? e})`));
    process.on("unhandledRejection", (e) => bloquearPorFalla(`error interno del hook (${e?.message ?? e})`));
  }
  let crudo = "";
  try {
    for await (const trozo of process.stdin) crudo += trozo;
    const entrada = JSON.parse(crudo);
    if (entrada && typeof entrada === "object" && !Array.isArray(entrada)) return entrada;
  } catch {
    // cae abajo
  }
  if (!fallaCerrada) return {};
  bloquearPorFalla("no se pudo leer la entrada del hook (JSON ilegible o vacío)");
}

// 0.4.1: ajustes que un proyecto cambia a propósito, una línea por ajuste, en <proyecto>/.claude/ajustes-harness.txt
// (archivo de control: lo escribe una persona, el agente no puede).
//   pruebas-desde-raiz            E4: en shell, las rutas protegidas se calzan desde la raíz. Apagado por defecto.
//   secretos-patrones-citados     secretos: se ignoran el patrón entre comillas de sed, grep, awk, perl y rg, y el
//                                 texto de un heredoc a cat o tee. ENCENDIDO por defecto desde la 0.4.3 (Joaquín,
//                                 18/11/2026); la línea se acepta pero ya no hace falta.
//   sin-secretos-patrones-citados apaga el anterior y vuelve al comportamiento de la 0.4.0.
export const AJUSTES = ["pruebas-desde-raiz", "secretos-patrones-citados", "sin-secretos-patrones-citados"];
export function leerAjustes(entrada) {
  try {
    const proyecto = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
    if (!proyecto) return new Set();
    const texto = readFileSync(join(proyecto, ".claude", "ajustes-harness.txt"), "utf8");
    const lineas = texto.split(/\r?\n/).map((l) => l.replace(/#.*$/, "").trim());
    return new Set(lineas.filter((l) => AJUSTES.includes(l)));
  } catch {
    return new Set();
  }
}

export function registrar(entrada, datos) {
  try {
    const proyecto = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
    if (!proyecto) return;
    const dir = join(proyecto, ".emba");
    mkdirSync(dir, { recursive: true });
    const linea = { fecha: new Date().toISOString(), sesion: entrada.session_id, harness: versionHarness(), ...datos };
    appendFileSync(join(dir, "metricas.jsonl"), JSON.stringify(linea) + "\n");
  } catch {
    // las métricas nunca deben romper la sesión del agente
  }
}
