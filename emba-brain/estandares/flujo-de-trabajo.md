---
dueño: plataforma-agentica
estado: vigente
revisado: 2026-12-04
vence: 2027-03-04
fuentes: [../decisiones/ADR-E001-desarrollo-agentico-federado.md]
---
# Flujo de trabajo con agentes

1. **Propuesta** (`/emba-harness:proponer-cambio`): qué cambia, por qué y qué requerimientos (ID) cubre.
   No se implementa sin aprobación explícita del desarrollador que pidió el cambio.
2. **Rama propia; primero la prueba que falla.**
3. **Verificación con evidencia** (`/emba-harness:verificar`): salida real de las pruebas, no afirmaciones.
4. **Revisión independiente** (`/emba-harness:revisar`): la hace un agente o una persona distinta del autor.
   El autor nunca aprueba su propio cambio.
5. **PR** con la evidencia; se une con CI en verde y la aprobación del desarrollador (ver «Quién aprueba»).
6. **Cierre** (`/emba-harness:cerrar-fase`): actualizar ADR, RUNBOOK y guía de pruebas si algo cambió, y
   registrar lecciones candidatas en el brain de empresa.

Se delega siempre al agente: redacción de propuestas, pruebas, implementación acotada, documentación.
Revisa siempre una persona: seguridad, migraciones de datos, integraciones y todo lo irreversible.

## Quién aprueba (método 1.1, decisiones 4, 5 y 7 del 04/12/2026)

No hay rol de líder técnico. El **agente es el autor** del cambio y abre el PR con su propia cuenta de GitHub; el
**desarrollador que pidió el cambio** lo aprueba como revisor. Nadie aprueba un PR propio.

Cada PR lleva una etiqueta de tamaño: `tamaño-0`, `1`, `2`, `3`, `5`, `8` o `13`. Además:

- `riesgo` (seguridad, datos, integraciones, algo irreversible) sube el tamaño a **5 como mínimo**;
- `urgencia` se marca aparte, sin cambiar el tamaño.

| El PR lleva | Aprueba el desarrollador |
| --- | --- |
| `tamaño-0` a `tamaño-5`, sin `riesgo` ni `urgencia` | En el chat con el agente |
| `tamaño-8`, `tamaño-13`, `riesgo` o `urgencia` | Con una **revisión formal aprobada en GitHub** |

El check `revision-formal` (plantilla del harness 0.5) no deja unir el segundo grupo sin esa revisión, y es
obligatorio en la protección de la rama principal. Donde no hay GitHub Actions, el desarrollador corre
`node scripts/revision-formal.mjs <número de PR>` antes de unir.

## Perfiles (decisión 3)

Joaquín asigna a cada persona un perfil, que llega con la política de su máquina (`politica/`):

- **guiado**: sin modo automático ni modo sin permisos; no apaga piezas; las skills del flujo piden confirmación.
- **autónomo**: modo automático permitido (el modo sin permisos no); puede apagar a mano piezas no críticas en
  `.claude/ajustes-harness.txt` (pruebas protegidas, revisión por otro agente, chequeos ocultos y OpenSpec, diseño
  y mirada salvo las primeras pantallas, carriles, métricas y lecciones). Las piezas apagadas se nombran en el PR.

El **núcleo** no lo apaga nadie: secretos, comandos peligrosos, salida de la máquina, archivos de control y
configuración de Claude Code, modo sin permisos prohibido, unir a la rama principal solo con aprobación de una
persona, y la revisión formal de los cambios de tamaño 8 o más, de riesgo o urgentes.
