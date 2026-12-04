// 0.5.0 (decisión 3 de la 1.1, 04/12/2026): perfiles guiado y autónomo, y piezas que se apagan a mano.
//
// El perfil lo asigna Joaquín por persona y llega en la variable EMBA_PERFIL, que pone la política administrada de la
// máquina (politica/guiado o politica/autonomo). El agente no la puede cambiar: los hooks la reciben de Claude Code,
// no de los comandos del agente, y la política gana a la configuración del proyecto. Sin política, o con un valor
// desconocido, el perfil es «guiado» (el más estricto).
//
// Las piezas se apagan en .claude/ajustes-harness.txt (archivo de control: lo escribe una persona) con una línea
// «apagar <pieza>». Solo valen en el perfil autónomo. El núcleo no se apaga nunca: si una línea lo nombra, se ignora
// y se avisa al empezar la sesión.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const PERFILES = ["guiado", "autonomo"];

export const NUCLEO = [
  "secretos",
  "comandos-peligrosos",
  "salida-de-la-maquina",
  "archivos-de-control",
  "modo-sin-permisos",
  "aprobacion-para-unir",
  "revision-formal",
];

// Lo que hace cada pieza al apagarse está en plantillas/ajustes-harness.txt. «modo-automatico» no se apaga en este
// archivo: lo permite la política del perfil autónomo.
export const APAGABLES = [
  "pruebas-protegidas",
  "revision-por-agente",
  "chequeos-ocultos",
  "diseno-y-mirada",
  "carriles",
  "metricas",
  "lecciones",
];

export function leerPerfil(env = process.env) {
  const valor = String(env.EMBA_PERFIL ?? "").trim().toLowerCase().replace("ó", "o");
  return PERFILES.includes(valor) ? valor : "guiado";
}

// Devuelve las líneas «apagar …» del archivo de ajustes, sin filtrar.
export function pedidosDeApagar(texto) {
  return String(texto ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*$/, "").trim())
    .map((l) => l.match(/^apagar\s+(\S+)$/i)?.[1]?.toLowerCase())
    .filter(Boolean);
}

// Separa los pedidos en apagadas (valen), ignoradas (con el motivo) según el perfil.
export function evaluarApagado(texto, perfil) {
  const apagadas = [];
  const ignoradas = [];
  for (const pieza of pedidosDeApagar(texto)) {
    if (NUCLEO.includes(pieza)) ignoradas.push({ pieza, motivo: "es parte del núcleo, nadie la apaga" });
    else if (!APAGABLES.includes(pieza)) ignoradas.push({ pieza, motivo: "no es una pieza conocida" });
    else if (perfil !== "autonomo") ignoradas.push({ pieza, motivo: "el perfil guiado no apaga piezas" });
    else if (!apagadas.includes(pieza)) apagadas.push(pieza);
  }
  return { apagadas, ignoradas };
}

function textoAjustes(entrada = {}) {
  try {
    const proyecto = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
    return proyecto ? readFileSync(join(proyecto, ".claude", "ajustes-harness.txt"), "utf8") : "";
  } catch {
    return "";
  }
}

export function estadoDelProyecto(entrada = {}, env = process.env) {
  const perfil = leerPerfil(env);
  return { perfil, ...evaluarApagado(textoAjustes(entrada), perfil) };
}

export function piezaApagada(entrada, pieza) {
  return estadoDelProyecto(entrada).apagadas.includes(pieza);
}

// Skills del flujo que el agente lanza solo (decisión 6). En el perfil guiado, la persona lo confirma en un diálogo.
export const HABILIDADES_DEL_FLUJO = ["proponer-cambio", "revisar", "cerrar-fase", "nuevo-proyecto"];
export function habilidadDelFlujo(nombre) {
  const corto = String(nombre ?? "").trim().replace(/^\//, "").split(":").pop();
  return HABILIDADES_DEL_FLUJO.includes(corto) ? corto : null;
}
