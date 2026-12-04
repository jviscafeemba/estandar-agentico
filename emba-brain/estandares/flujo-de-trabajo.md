---
dueño: plataforma-agentica
estado: vigente
revisado: 2026-12-04
vence: 2027-03-04
fuentes: [../decisiones/ADR-E001-desarrollo-agentico-federado.md]
---
# Flujo de trabajo con agentes

> Norma genérica del método (1.2). La versión que rige en la empresa está en su brain privado.

1. **Propuesta** (`/emba-harness:proponer-cambio`): qué cambia, por qué y qué requerimientos (ID) cubre.
   No se implementa sin aprobación explícita del desarrollador que pidió el cambio.
2. **Rama propia; primero la prueba que falla.**
3. **Verificación con evidencia** (`/emba-harness:verificar`): salida real de las pruebas, no afirmaciones.
4. **Revisión independiente** (`/emba-harness:revisar`): la hace un agente revisor que no vio la implementación.
   Quien produce no aprueba: el agente es el autor y el desarrollador lo aprueba.
5. **PR** con la evidencia. Se une con CI en verde y la aprobación del desarrollador en el chat; **lo une el
   desarrollador** (ver «Quién aprueba»).
6. **Cierre** (`/emba-harness:cerrar-fase`): actualizar ADR, RUNBOOK y guía de pruebas si algo cambió, y
   registrar lecciones candidatas en el brain de empresa.

Se delega siempre al agente: redacción de propuestas, pruebas, implementación acotada, documentación.
Revisa siempre una persona: seguridad, migraciones de datos, integraciones y todo lo irreversible.

## Quién aprueba

- El **desarrollador que pidió el cambio** aprueba todo; no hay otro rol que apruebe.
- El agente trabaja con la **cuenta de GitHub del desarrollador**: con ella hace los commits, el push y abre el PR.
  No hay una cuenta de GitHub aparte para el agente.
- Como GitHub no deja aprobar un PR propio, la **aprobación del desarrollador queda en el chat** con el agente, por
  escrito («OK, unir»). Después **el desarrollador une el PR a la rama principal** él mismo. El agente nunca une: el
  harness bloquea `gh pr merge` siempre.
- No se exige una revisión formal en GitHub ni hay un check que la pida.

## Tamaño: guía de estimación

Cada PR puede llevar una etiqueta de tamaño: `tamaño-0`, `1`, `2`, `3`, `5`, `8` o `13`. Además:

- `riesgo` (seguridad, datos, integraciones, algo irreversible) sube el tamaño a **5 como mínimo**;
- `urgencia` se marca aparte, sin cambiar el tamaño; la revisión por agente puede ir después de unir.

Son una **guía para estimar** y para que el desarrollador sepa cuánto cuidado poner antes de dar su OK. Ningún
check las exige ni bloquea la unión.

## Piezas del método

Un solo perfil para todos y una sola política administrada (`politica/managed-settings.json`).

- **Todo empieza encendido.** Una persona puede apagar piezas no críticas **en su máquina**, con líneas
  `apagar <pieza>` en `.claude/ajustes-harness.local.txt` del proyecto. Ese archivo no va a git y no queda registro
  en el PR.
- **Se puede apagar:** el bloqueo del modo automático, el diálogo para lanzar las skills del flujo, pruebas
  protegidas, revisión por otro agente, chequeos ocultos y OpenSpec, diseño y mirada (salvo las primeras pantallas),
  carriles, métricas y lecciones.
- **El núcleo no lo apaga nadie:** secretos, comandos peligrosos, salida de la máquina, archivos de control y
  configuración de Claude Code, modo sin permisos prohibido, y unir a la rama principal solo con aprobación de una
  persona.
