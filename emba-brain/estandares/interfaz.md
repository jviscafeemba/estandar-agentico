---
dueño: plataforma-agentica
estado: vigente
revisado: 2026-12-04
vence: 2027-03-04
fuentes: ["emba-harness: plantillas/estilo-visual.md", ../seguridad-datos/clasificacion.md]
---
# Interfaz de las aplicaciones internas

> Norma genérica del método. La versión que rige en la empresa (historia, marca por empresa, herramienta de diseño
> elegida) está en su brain privado.

Base común para todo proyecto con pantallas. Lo propio de cada proyecto (tokens concretos, marca, componentes y
pantallas de ejemplo) vive en su `docs/diseno/estilo-visual.md`, que se arma desde la plantilla
`emba-harness/plantillas/estilo-visual.md` y no repite este documento.

**Por qué existe.** Lo que el usuario espera sin pedirlo no sale de ningún requerimiento: una app puede pasar todas
sus pruebas y salir sin ningún estilo. Por eso el plan asigna la interfaz como tema transversal y el harness lo exige.

## Lo que todo proyecto con pantallas tiene

1. Un RNF de interfaz que cita su `docs/diseno/estilo-visual.md`.
2. Tokens (colores, tipografía, espaciado) en **un solo** archivo de código. Los componentes no usan valores sueltos.
3. Componentes base propios: botón, campo, tabla, mensaje, diálogo, encabezado.
4. **CSS propio con tokens** como opción por defecto. Para los controles difíciles de hacer accesibles (diálogo,
   combobox, menú) se usa una librería sin estilos ("headless"), decidida en un ADR del proyecto. Un framework visual
   completo también requiere ADR.
5. Capturas en cada PR con pantallas, y una persona que ve la app funcionando después del primer cambio con
   pantallas y al cierre (skill `emba-harness:mirar-producto`).
6. **Paso de diseño antes de la spec** en el primer cambio con pantallas (skill `emba-harness:disenar-interfaz`): el
   agente propone 2 o 3 direcciones con datos sintéticos, una persona elige una y recién entonces se escribe
   `estilo-visual.md`, con «Dirección elegida por: persona, dd/mm/aaaa» y capturas. Una spec con pantallas se aprueba
   **viendo** esas capturas o el proyecto, no leyendo una tabla de tokens.

- **Fuente de verdad:** el repositorio. Lo que se decide en una herramienta de diseño entra al repo por el flujo de
  siempre (spec, prueba, PR).
- **Regla de datos:** a una herramienta externa de diseño se suben solo componentes y pantallas con **datos
  sintéticos**. Nunca datos de personas (clase «Personal» de [la clasificación](../seguridad-datos/clasificacion.md)).

## Accesibilidad (WCAG 2.2 AA)

- Contraste de texto ≥ 4,5:1 (≥ 3:1 en texto grande, bordes de controles e íconos con significado).
- Todo se puede usar con el teclado, en un orden lógico y con el foco siempre visible.
- Todo campo tiene etiqueta visible; el error se asocia al campo y dice cómo corregirlo.
- El color nunca es la única señal: un estado también lleva texto o ícono.
- Una prueba automática (axe o equivalente) corre sobre las pantallas de ejemplo.

## Estados de cada pantalla

Toda pantalla que muestra datos define cuatro estados: **cargando**, **vacío** (qué hacer para que haya datos),
**error** (qué pasó y qué hacer) y **sin permiso** (a quién pedirlo). La spec los nombra en escenarios.

## Textos

- Frases cortas, con el trato que defina la empresa. Los botones dicen la acción («Guardar borrador», no «Aceptar»).
- Fechas dd/mm/aaaa. Montos según [L-001](../lecciones/L-001-montos-en-bs.md) mientras sea candidata (ejemplo).
- Los mensajes no muestran detalles técnicos (trazas, SQL, IDs internos); esos van al log.
- Los términos de negocio siguen el [glosario](../glosario/negocio.md).

## Marca

Cada empresa define logo, color primario y fuente en su brain privado. Mientras no estén, cada proyecto usa una
paleta neutra provisional y deja la marca como pregunta abierta. **No se inventan colores ni logos.**

## Cómo se impone

Lo verificable no se escribe aquí. Lo impone `emba-harness`:
- `verificar-proyecto` falla si un proyecto con pantallas no tiene `docs/diseno/estilo-visual.md`, o si el plan
  deja un tema transversal sin asignar;
- la plantilla de `openspec/config.yaml` exige que toda spec con pantallas cite el estilo;
- los agentes `revisor-spec` y `revisor` lo contrastan.
