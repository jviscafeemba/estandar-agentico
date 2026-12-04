#!/usr/bin/env node
// Hook PreToolUse sobre toda herramienta (0.6.0, método 1.2). «Todo activado» incluye el diálogo de confirmación: en el
// modo automático nadie ve los diálogos (C-14). Desde la 1.2 la política única ya no lleva disableAutoMode, para que
// cada persona lo pueda prender en su máquina; por eso lo frena este hook:
//   - modo «auto»: se bloquea, salvo que la persona haya escrito «apagar modo-automatico» en
//     .claude/ajustes-harness.local.txt (no va a git);
//   - modo «bypassPermissions»: se bloquea siempre. Es núcleo (modo sin permisos prohibido) y además lo prohíbe la
//     política.
// Los demás modos pasan. Falla cerrado (onFailure: "block" en hooks.json y leerEntrada).
import { leerEntrada, registrar } from "./lib/io.mjs";
import { ARCHIVO_LOCAL, piezaApagada } from "./lib/piezas.mjs";

const entrada = await leerEntrada();
const modo = entrada.permission_mode;

if (modo === "bypassPermissions") {
  registrar(entrada, { evento: "bloqueo", regla: "modo-sin-permisos", herramienta: entrada.tool_name, hook: "modo-automatico" });
  process.stderr.write(
    "Bloqueado por emba-harness: el modo sin permisos está prohibido (núcleo del método; no se apaga). " +
      "Pedile a la persona que pase la sesión al modo normal y cerrá con ESPERA.\n",
  );
  process.exit(2);
}

if (modo === "auto" && !piezaApagada(entrada, "modo-automatico")) {
  registrar(entrada, { evento: "bloqueo", regla: "modo-automatico", herramienta: entrada.tool_name, hook: "modo-automatico" });
  process.stderr.write(
    "Bloqueado por emba-harness: el modo automático está apagado por defecto, porque en él nadie ve los diálogos de " +
      "confirmación. Pedile a la persona que pase la sesión al modo normal. Si quiere usar el modo automático en su " +
      `máquina, lo habilita ella con la línea «apagar modo-automatico» en ${ARCHIVO_LOCAL}. Cerrá con ESPERA.\n`,
  );
  process.exit(2);
}
process.exit(0);
