# Política administrada (ADR-E002)

Desde el método 1.2 (04/12/2026) hay **una sola política**, `managed-settings.json`, igual para todas las personas.
Reemplaza a las dos de la 1.1 (`guiado/` y `autonomo/`). Joaquín: «no debería ser dos perfiles, debería ser uno que
inicie siempre con todo activado».

- **Todo empieza encendido.** Una persona puede apagar piezas no críticas **en su máquina**, con líneas
  `apagar <pieza>` en `.claude/ajustes-harness.local.txt` de cada proyecto. Ese archivo no va a git (lo excluye la
  plantilla de `.gitignore`) y no queda registro en el PR. Piezas y efecto: `emba-harness/plantillas/ajustes-harness.local.txt`.
- **El núcleo no se apaga:** secretos, comandos peligrosos, salida de la máquina, archivos de control y configuración
  de Claude Code, modo sin permisos prohibido y unir a la rama principal solo con aprobación de una persona.
- **Modo automático:** la política **no** lleva `disableAutoMode`, para que cada persona lo pueda prender en su
  máquina. Lo frena el hook `modo-automatico` del harness hasta que la persona escriba `apagar modo-automatico` en su
  archivo local. *Supuesto a confirmar por Joaquín* (ver `docs/metodo-1.0.md`, método 1.2).

`managed-settings.json` es la capa de seguridad que **no depende** de la versión del plugin de cada proyecto:
Claude Code la aplica por encima de cualquier configuración de usuario o de proyecto.

- En Windows va en `C:\Program Files\ClaudeCode\managed-settings.json` (requiere administrador).
- **En esta prueba de concepto no se instala.** Instalarla cambia el comportamiento de Claude Code en toda la
  máquina, incluidos los proyectos reales. La decide e instala una persona, después de revisarla.
- Antes de instalarla se reemplazan las dos rutas de `strictKnownMarketplaces`: la del repositorio del método
  (marketplace `emba-local`, el harness) y la de la copia local del brain privado `emba-brain` (marketplace
  `emba-brain`, plugin `emba-empresa`).

Qué impone:

| Clave | Efecto |
| --- | --- |
| `permissions.deny` | Ningún agente lee ni edita archivos de entorno ni `secrets/`, ni hace push forzado o reset duro |
| `Edit(**/.claude/protegidos.txt)` y los demás archivos de control, incluidos `.claude/ajustes-harness.local.txt`, `.claude/settings*.json` y `.mcp.json` | El agente no los edita con sus herramientas. No frena un script propio (`node -e`): por eso el hook `proteger-pruebas` también los cuida en el shell |
| `disableBypassPermissionsMode` | Nadie puede saltarse los permisos (núcleo; el hook `modo-automatico` también lo bloquea) |
| `strictKnownMarketplaces` | Solo se instalan plugins de los dos marketplaces aprobados |

Endurecimiento posible para producción (no incluido para no romper configuraciones existentes):
`allowManagedHooksOnly` y `allowManagedPermissionRulesOnly`. Si se activan, los hooks del plugin deben
declararse acá. Ojo: `strictKnownMarketplaces` sin `{"source": "skills-dir"}` deja de cargar skills de directorio.
