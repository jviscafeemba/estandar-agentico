#!/usr/bin/env node
// Hook SessionStart (0.6.0; era perfil-sesion.mjs en la 0.5.0): le dice al agente qué piezas apagó la persona en su
// máquina (.claude/ajustes-harness.local.txt), para que las skills salten esos pasos. Avisa las líneas «apagar» que se
// ignoraron (núcleo, pieza desconocida o escritas en el archivo versionado). Nunca bloquea.
import { leerEntrada, registrar } from "./lib/io.mjs";
import { ARCHIVO_LOCAL, estadoDelProyecto } from "./lib/piezas.mjs";

const entrada = await leerEntrada({ fallaCerrada: false });
const { apagadas, ignoradas } = estadoDelProyecto(entrada);
const lineas = [
  apagadas.length
    ? `emba-harness: piezas apagadas en esta máquina (${ARCHIVO_LOCAL}): ${apagadas.join(", ")}. Saltá esos pasos; ` +
      "lo decidió la persona en su máquina y no hace falta nombrarlo en el PR. El resto del flujo aplica."
    : "emba-harness: todas las piezas encendidas; el flujo completo aplica (incluidos el diálogo para lanzar las skills del flujo y el bloqueo del modo automático).",
];
for (const i of ignoradas) lineas.push(`Línea ignorada «apagar ${i.pieza}»: ${i.motivo}. Avisale a la persona.`);
// El registro queda en .emba/metricas.jsonl, que no va a git.
if (apagadas.length || ignoradas.length) registrar(entrada, { evento: "piezas", apagadas, ignoradas: ignoradas.map((i) => i.pieza) });
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: lineas.join("\n") } }) + "\n");
