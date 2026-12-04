// 0.6.0 (método 1.2, 04/12/2026): un solo perfil, que empieza con todo encendido. Reemplaza a perfil.mjs (0.5.0):
// ya no hay perfiles guiado y autónomo ni variable de perfil.
//
// Una persona apaga piezas no críticas EN SU MÁQUINA, con líneas «apagar <pieza>» en
// .claude/ajustes-harness.local.txt. Ese archivo no va a git (la plantilla de .gitignore lo excluye) y es archivo de
// control: el agente no lo escribe. No queda registro en el PR (Joaquín: «se puede apagar localmente y ya. los demás
// no sabrán que pasó»).
//
// Las líneas «apagar» del archivo versionado .claude/ajustes-harness.txt se ignoran con aviso: apagar lo decide cada
// persona en su máquina, no el proyecto. Los demás ajustes de ese archivo (pruebas-desde-raiz…) siguen valiendo: los
// lee lib/io.mjs.
//
// El núcleo no se apaga nunca: una línea que lo nombra se ignora y se avisa al empezar la sesión.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const ARCHIVO_LOCAL = ".claude/ajustes-harness.local.txt";
export const ARCHIVO_VERSIONADO = ".claude/ajustes-harness.txt";

export const NUCLEO = [
  "secretos",
  "comandos-peligrosos",
  "salida-de-la-maquina",
  "archivos-de-control",
  "modo-sin-permisos",
  "aprobacion-para-unir",
];

// Lo que hace cada pieza al apagarse está en plantillas/ajustes-harness.local.txt.
export const APAGABLES = [
  "modo-automatico",
  "dialogo-habilidades",
  "pruebas-protegidas",
  "revision-por-agente",
  "chequeos-ocultos",
  "diseno-y-mirada",
  "carriles",
  "metricas",
  "lecciones",
];

// Devuelve las líneas «apagar …» de un texto, sin filtrar.
export function pedidosDeApagar(texto) {
  return String(texto ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*$/, "").trim())
    .map((l) => l.match(/^apagar\s+(\S+)$/i)?.[1]?.toLowerCase())
    .filter(Boolean);
}

// Separa los pedidos en apagadas (valen) e ignoradas (con el motivo).
export function evaluarApagado(textoLocal, textoVersionado = "") {
  const apagadas = [];
  const ignoradas = [];
  for (const pieza of pedidosDeApagar(textoVersionado))
    ignoradas.push({
      pieza,
      motivo: `está en ${ARCHIVO_VERSIONADO}, que va a git; apagar una pieza va solo en ${ARCHIVO_LOCAL}, en la máquina de cada persona`,
    });
  for (const pieza of pedidosDeApagar(textoLocal)) {
    if (NUCLEO.includes(pieza)) ignoradas.push({ pieza, motivo: "es parte del núcleo, nadie la apaga" });
    else if (!APAGABLES.includes(pieza)) ignoradas.push({ pieza, motivo: "no es una pieza conocida" });
    else if (!apagadas.includes(pieza)) apagadas.push(pieza);
  }
  return { apagadas, ignoradas };
}

function leerDelProyecto(entrada, rel) {
  try {
    const proyecto = process.env.CLAUDE_PROJECT_DIR || entrada?.cwd;
    return proyecto ? readFileSync(join(proyecto, ...rel.split("/")), "utf8") : "";
  } catch {
    return "";
  }
}

export function estadoDelProyecto(entrada = {}) {
  return evaluarApagado(leerDelProyecto(entrada, ARCHIVO_LOCAL), leerDelProyecto(entrada, ARCHIVO_VERSIONADO));
}

export function piezaApagada(entrada, pieza) {
  return estadoDelProyecto(entrada).apagadas.includes(pieza);
}

// Skills del flujo que el agente lanza solo (decisión 6 de la 1.1). Con «dialogo-habilidades» encendida, la persona lo
// confirma en un diálogo de la app.
export const HABILIDADES_DEL_FLUJO = ["proponer-cambio", "revisar", "cerrar-fase", "nuevo-proyecto"];
export function habilidadDelFlujo(nombre) {
  const corto = String(nombre ?? "").trim().replace(/^\//, "").split(":").pop();
  return HABILIDADES_DEL_FLUJO.includes(corto) ? corto : null;
}
