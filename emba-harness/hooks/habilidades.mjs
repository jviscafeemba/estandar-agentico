#!/usr/bin/env node
// Hook PreToolUse sobre Skill (0.5.0, decisión 6 de la 1.1; 0.6.0, método 1.2): el agente lanza las skills del flujo
// (proponer-cambio, revisar, cerrar-fase, nuevo-proyecto). Con la pieza «dialogo-habilidades» encendida (por defecto),
// la persona lo confirma en el diálogo de la app; sin una persona que vea el diálogo, se bloquea. Si la persona la apagó
// en su máquina (.claude/ajustes-harness.local.txt), pasa sin preguntar.
import { leerEntrada, registrar } from "./lib/io.mjs";
import { habilidadDelFlujo, piezaApagada } from "./lib/piezas.mjs";
import { hayPersonaQueVe } from "./lib/reglas-v3.mjs";

const entrada = await leerEntrada();
const datos = entrada.tool_input ?? {};
const habilidad = habilidadDelFlujo(datos.skill ?? datos.name ?? datos.command);
if (!habilidad || piezaApagada(entrada, "dialogo-habilidades")) process.exit(0);

if (!hayPersonaQueVe(entrada.permission_mode)) {
  registrar(entrada, { evento: "bloqueo", regla: "habilidad-sin-persona", habilidad, hook: "habilidades" });
  process.stderr.write(
    `Bloqueado por emba-harness: lanzar ${habilidad} lo confirma una persona en el diálogo de la app, ` +
      `y en el modo de permisos «${entrada.permission_mode ?? "desconocido"}» nadie lo ve. Pedile que pase la sesión ` +
      "al modo normal y cerrá con ESPERA.\n",
  );
  process.exit(2);
}
registrar(entrada, { evento: "habilidad-pedida", habilidad, hook: "habilidades" });
process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "ask",
      permissionDecisionReason: `emba-harness: el agente quiere lanzar ${habilidad}. Confirmá si es el paso que corresponde.`,
    },
  }) + "\n",
);
