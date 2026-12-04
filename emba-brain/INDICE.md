---
dueño: plataforma-agentica
estado: vigente
revisado: 2026-12-04
vence: 2027-01-27
fuentes: [decisiones/ADR-E001-desarrollo-agentico-federado.md]
---
# Brain de empresa de ejemplo — índice

> **Ejemplo genérico** (método 1.2, 04/12/2026). El brain real de la empresa vive en un repositorio privado aparte
> (`emba-brain`, plugin `emba-empresa` de su marketplace `emba-brain`). Aquí quedan la estructura, normas genéricas y
> ejemplos ficticios que usan las demos de este repositorio.

Conocimiento transversal a todos los proyectos. Lo propio de un proyecto vive en su repositorio.
Este índice enlaza; no copia. Leé solo el documento que necesites.

| Necesito… | Documento |
| --- | --- |
| Cómo se trabaja con agentes (flujo, revisión, evidencia) | [estandares/flujo-de-trabajo.md](estandares/flujo-de-trabajo.md) |
| Qué va en el AGENTS.md de un proyecto | [estandares/contexto-agentes.md](estandares/contexto-agentes.md) |
| Manejo de secretos y credenciales | [estandares/secretos.md](estandares/secretos.md) |
| Compuertas mínimas de CI | [estandares/ci.md](estandares/ci.md) |
| Interfaz de las apps (accesibilidad, estados, textos, marca) | [estandares/interfaz.md](estandares/interfaz.md) |
| Numeración de facturas y documentos fiscales (ficticio) | [estandares/documentos-fiscales.md](estandares/documentos-fiscales.md) |
| Términos de negocio (ficticios: factura, código de almacén…) | [glosario/negocio.md](glosario/negocio.md) |
| Páginas de proceso (plantilla y reglas comunes) | [procesos/README.md](procesos/README.md) |
| Qué sistemas existen y cómo se integran (ficticio) | [sistemas/mapa.md](sistemas/mapa.md) |
| Clasificación de datos y qué puede ver un agente | [seguridad-datos/clasificacion.md](seguridad-datos/clasificacion.md) |
| Decisiones de empresa | [ADR-E001](decisiones/ADR-E001-desarrollo-agentico-federado.md), [ADR-E002](decisiones/ADR-E002-politica-seguridad-agentes.md) |
| Lecciones candidatas (aún no son estándar) | [lecciones/README.md](lecciones/README.md) |

Reglas del brain: cada documento lleva `dueño`, `estado`, `revisado`, `vence` y `fuentes`.
Un documento vencido o con `estado: ejemplo` no se usa como norma: se avisa a su dueño. Lo verificable no se escribe aquí:
se convierte en hook, prueba o compuerta de CI del plugin `emba-harness`.
