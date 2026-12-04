#!/usr/bin/env node
// Hook SessionStart (0.5.0): le dice al agente el perfil de la persona y qué piezas están apagadas en el proyecto,
// para que las skills salten esos pasos. Avisa las líneas «apagar» que se ignoraron. Nunca bloquea.
import { leerEntrada, registrar } from "./lib/io.mjs";
import { estadoDelProyecto } from "./lib/perfil.mjs";

const entrada = await leerEntrada({ fallaCerrada: false });
const { perfil, apagadas, ignoradas } = estadoDelProyecto(entrada);
const lineas = [
  `emba-harness: perfil «${perfil}».`,
  perfil === "guiado"
    ? "Perfil guiado: el modo automático no está permitido; al lanzar proponer-cambio, revisar, cerrar-fase o nuevo-proyecto, la persona lo confirma en un diálogo."
    : "Perfil autónomo: el modo automático está permitido; las skills del flujo se lanzan sin diálogo.",
  apagadas.length
    ? `Piezas apagadas en este proyecto (.claude/ajustes-harness.txt): ${apagadas.join(", ")}. Saltá esos pasos y nombralos en la descripción del PR, en una sección «Piezas apagadas».`
    : "Ninguna pieza apagada: el flujo completo aplica.",
];
for (const i of ignoradas) lineas.push(`Línea ignorada «apagar ${i.pieza}»: ${i.motivo}. Avisale a la persona.`);
if (apagadas.length || ignoradas.length) registrar(entrada, { evento: "perfil", perfil, apagadas, ignoradas: ignoradas.map((i) => i.pieza) });
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: lineas.join("\n") } }) + "\n");
