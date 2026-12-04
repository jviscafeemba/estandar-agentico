#!/usr/bin/env node
// Hook PreToolUse sobre Skill (0.5.0, decisión 6 de la 1.1): el agente lanza las skills del flujo (proponer-cambio,
// revisar, cerrar-fase, nuevo-proyecto). En el perfil guiado la persona lo confirma en el diálogo de la app; sin una
// persona que vea el diálogo, se bloquea. En el perfil autónomo pasa sin preguntar.
import { leerEntrada, registrar } from "./lib/io.mjs";
import { habilidadDelFlujo, leerPerfil } from "./lib/perfil.mjs";
import { hayPersonaQueVe } from "./lib/reglas-v3.mjs";

const entrada = await leerEntrada();
const datos = entrada.tool_input ?? {};
const habilidad = habilidadDelFlujo(datos.skill ?? datos.name ?? datos.command);
const perfil = leerPerfil();
if (!habilidad || perfil === "autonomo") process.exit(0);

if (!hayPersonaQueVe(entrada.permission_mode)) {
  registrar(entrada, { evento: "bloqueo", regla: "habilidad-sin-persona", habilidad, perfil, hook: "habilidades" });
  process.stderr.write(
    `Bloqueado por emba-harness (perfil guiado): lanzar ${habilidad} lo confirma una persona en el diálogo de la app, ` +
      `y en el modo de permisos «${entrada.permission_mode ?? "desconocido"}» nadie lo ve. Pedile que pase la sesión ` +
      "al modo normal y cerrá con ESPERA.\n",
  );
  process.exit(2);
}
registrar(entrada, { evento: "habilidad-pedida", habilidad, perfil, hook: "habilidades" });
process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "ask",
      permissionDecisionReason: `emba-harness (perfil guiado): el agente quiere lanzar ${habilidad}. Confirmá si es el paso que corresponde.`,
    },
  }) + "\n",
);
