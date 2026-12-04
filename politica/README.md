# Política administrada (ADR-E002)

Desde la 1.1 hay **una política por perfil** (decisión 3, 04/12/2026). Joaquín asigna el perfil a cada persona y se
instala el archivo que corresponde:

| Perfil | Archivo | Diferencia |
| --- | --- | --- |
| guiado | `guiado/managed-settings.json` | Prohíbe el modo automático y el modo sin permisos. No apaga piezas |
| autónomo | `autonomo/managed-settings.json` | Permite el modo automático; el modo sin permisos sigue prohibido. Puede apagar piezas no críticas en `.claude/ajustes-harness.txt` |

Las dos ponen `EMBA_PERFIL` en `env`: así lo leen los hooks del harness 0.5. El agente no la puede cambiar. Sin
política instalada, el harness trata a la persona como **guiado**.

`managed-settings.json` es la capa de seguridad que **no depende** de la versión del plugin de cada proyecto:
Claude Code la aplica por encima de cualquier configuración de usuario o de proyecto.

- En Windows va en `C:\Program Files\ClaudeCode\managed-settings.json` (requiere administrador).
- **En esta prueba de concepto no se instala.** Instalarla cambia el comportamiento de Claude Code en toda la
  máquina, incluidos los proyectos reales. La decide e instala una persona, después de revisarla.

Qué impone:

| Clave | Efecto |
| --- | --- |
| `permissions.deny` | Ningún agente lee ni edita archivos de entorno ni `secrets/`, ni hace push forzado o reset duro |
| `Edit(**/.claude/protegidos.txt)` y los demás archivos de control, incluidos `.claude/settings*.json` y `.mcp.json` | El agente no los edita con sus herramientas. No frena un script propio (`node -e`): por eso lo que vale es lo que se ve en el PR |
| `disableBypassPermissionsMode` | Nadie puede saltarse los permisos |
| `disableAutoMode` (solo guiado) | Nadie puede usar el modo automático, en el que nadie ve los diálogos (C-14). La documentación de Claude Code escribe la clave dentro de `permissions` y también en la raíz; van las dos hasta comprobar cuál lee la versión instalada |
| `strictKnownMarketplaces` | Solo se instalan plugins del marketplace aprobado |
| `env.EMBA_PERFIL` | El perfil (`guiado` o `autonomo`) que leen los hooks del harness 0.5 |

Endurecimiento posible para producción (no incluido para no romper configuraciones existentes):
`allowManagedHooksOnly` y `allowManagedPermissionRulesOnly`. Si se activan, los hooks del plugin deben
declararse acá. Ojo: `strictKnownMarketplaces` sin `{"source": "skills-dir"}` deja de cargar skills de directorio.
