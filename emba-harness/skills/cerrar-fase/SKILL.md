---
name: cerrar-fase
description: Cierre de una fase o de un cambio grande en el flujo EMBA. Usar cuando se termina una fase, se une un PR importante o el usuario pide la retro. Actualiza la documentación del proyecto y propone lecciones para el brain de empresa.
---

# Cerrar una fase

`<harness>` es la raíz del plugin: dos niveles arriba del directorio base de esta skill.

1. Revisá qué cambió desde el último cierre (`git log`).
2. Actualizá lo que corresponda del brain del proyecto:
   - un ADR nuevo si se tomó una decisión de arquitectura;
   - `RUNBOOK.md` si cambió la operación;
   - la guía de pruebas manuales si hay pantallas o flujos nuevos;
   - `AGENTS.md` solo si apareció una regla que el agente no puede deducir del código **y** no se puede
     convertir en prueba o hook. Mantenelo bajo 150 líneas.
3. Si el contexto del harness dice que «lecciones» está apagada en esta máquina (0.6.0), saltá este paso.
   Buscá correcciones repetidas: algo que una persona tuvo que corregirle al agente dos o más veces.
   - Si es propio del proyecto → prueba o regla en `AGENTS.md`.
   - Si es transversal → escribí una lección candidata en **`docs/lecciones-candidatas/L-<tema>.md` del
     proyecto** (no en el brain de empresa: desde una sesión de proyecto no se escribe ahí), con front-matter
     (`dueño`, `estado: candidata`, `revisado`, `vence` = hoy + 60 días, `fuentes`) — en `fuentes` y en el cuerpo
     citá los archivos del proyecto **como texto** («demo-facturas: docs/cambios/…»), nunca como enlace
     markdown, porque en el brain de empresa ese enlace queda roto (F-05-07) — y un título `# …` que diga la
     regla en una frase. Avisale al usuario: **la publica una persona en la retro**, con un PR al brain de empresa
     (`emba-brain/lecciones/` y su fila en `lecciones/README.md`). Así la ve el próximo proyecto (v3.1, C-04).
4. Si el proyecto tiene pantallas y es el cierre del plan: corré `/emba-harness:mirar-producto` sobre todas las
   pantallas de ejemplo del estilo visual y pedí que una persona la vea antes del PR final (0.4.0).
5. Revisá la tabla de temas transversales de `docs/plan/plan.md`: lo asignado se cumplió o tiene su pendiente.
6. Resumí las métricas de la fase:
   `node "<harness>/scripts/metricas.mjs" .`
