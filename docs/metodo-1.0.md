# Método agéntico EMBA 1.0 · vigente, sin congelamiento desde el 04/12/2026

- **Fecha:** 19/11/2026. **Decidió:** Joaquín Viscafe, en el chat de la orquestadora de ai-desempeno: «Sí, las dos»,
  sobre congelar el método y escribir el informe final.
- **Qué es la 1.0:** exactamente `emba-harness` 0.4.3, más `emba-brain/estandares/` y `PROPUESTA-METODOLOGIA.md`
  tal como están en `main` en esta fecha. No hay cambios de código. La etiqueta `metodo-1.0` marca el commit de unión
  de este documento.
- **Guía para el equipo:** `docs/guia-equipo-metodo-1.0.html`, en lenguaje simple y sin nombres internos: cómo
  funciona el método y cómo empezar, sin la evidencia. Publicada en
  https://claude.ai/code/artifact/9ecd22a2-83dd-4de3-a18d-7a279475ada4 (privada; se comparte desde su menú).
- **La prueba, para el equipo:** `docs/prueba-metodo-1.0.html`: cómo se probó en ai-desempeno, con cifras,
  capturas, lo que mostró cada pieza, lecciones y límites. Publicada en
  https://claude.ai/code/artifact/53ce3a74-3e01-4446-86f7-04e69dea3065 (privada).
- **Informe técnico:** `docs/informe-metodo-1.0.html`, para quien mantiene el método: versiones, elementos,
  hooks y archivos de control.

## Evidencia

| Prueba | Método | Resultado | Informe |
| --- | --- | --- | --- |
| Piloto de ai-desempeno, C-00 a C-06 (12 y 13/11/2026) | 0.3.3 | 5 de 6 criterios, 0 defectos escapados, 129,6 USD. La app salió sin estilo (P-029) | `ai-desempeno/docs/piloto/reporte-final.md` |
| C-08 «Interfaz», corrida 1 (16/11/2026) | 0.4.1 | Sin paso de diseño; se cerró sin unir (PR #15) | `ai-desempeno/docs/piloto/informe-metodo-04.html` |
| C-08 «Interfaz», corrida 2 (16 y 17/11/2026) | 0.4.2 | Diseño elegido por una persona y mirada antes del PR; unido (PR #17). 8 rondas de spec y unos 154 USD | `ai-desempeno/docs/piloto/informe-metodo-04.html` |
| C-09 «Listo para el piloto de RRHH» (en curso) | 0.4.3 | Autorizar pruebas desde un subagente: funciona | Se suma al cerrarse |

## Fin del congelamiento (04/12/2026)

- **Decidió:** Joaquín Viscafe, en el chat de la sesión de análisis del método: «quita el congelamiento».
- **Qué cambia:** la 1.1 se arma ahora, sin esperar la revisión del 15/01/2027. Sus decisiones se toman una a una
  y quedan en `docs/propuesta-metodo-1.1.html`. Las mejoras anotadas abajo se pueden implementar.
- **Qué no cambia:** todo cambio al método va por rama y PR, y se une con el OK de Joaquín en el chat. Los proyectos
  siguen con la 1.0 (harness 0.4.6) hasta que la 1.1 esté probada.
- La regla de abajo queda como historia.

## Decisiones de la 1.1

Las decide Joaquín Viscafe en el chat de la sesión de análisis del método; el detalle de cada una está en
`docs/propuesta-metodo-1.1.html`, sección «Decisiones».

| # | Fecha | Decisión | Pendiente para cumplirla |
| --- | --- | --- | --- |
| 1 | 04/12/2026 | Se quita el congelamiento de la 1.0 | — |
| 2 | 04/12/2026 | El brain de empresa real va a un repositorio privado aparte; el público queda con normas genéricas y ejemplos | **Ejecutada en la 1.2** (decisión 1.2-D): carpeta local `emba-brain` con su primer commit y el harness apuntando a ella. Falta: que Joaquín cree `jviscafeemba/emba-brain` y agregue el remoto |
| 3 | 04/12/2026 | **Reemplazada por la 1.2 (decisión 1.2-C): un solo perfil.** Dos perfiles por persona. **Guiado** (recién empieza con IA): política con los modos automático y sin permisos prohibidos; no apaga nada. **Autónomo** (sabe usar IA): modo automático permitido, sin permisos prohibido; puede apagar a mano las piezas no críticas. **Núcleo que nadie apaga:** secretos, comandos peligrosos, salida de la máquina, archivos de control y configuración de Claude Code, modo sin permisos prohibido, unir a la rama principal solo con aprobación de una persona, y cambios de tamaño 8, de riesgo o urgentes aprobados por una persona con una revisión formal en GitHub. **Se puede apagar** (solo una persona, en `.claude/ajustes-harness.txt`, y queda en el PR): modo automático, pruebas protegidas, revisión por otro agente, chequeos ocultos y OpenSpec, diseño y mirada (salvo primeras pantallas), carriles, métricas y lecciones. Joaquín asigna el perfil | Hecho en el harness 0.5.0: las dos políticas (`politica/guiado`, `politica/autonomo`) y «apagar <pieza>». Falta: criterio para pasar de guiado a autónomo; instalar la política en cada máquina |
| 4 | 04/12/2026 | **Reemplazada en parte por la 1.2 (1.2-B): sin revisión formal; los tamaños quedan como guía de estimación.** Tamaños 0, 1, 2, 3, 5, 8 y 13 con dos reglas: el riesgo sube a 5 como mínimo y exige una revisión formal en GitHub (es núcleo, vale para los dos perfiles); la urgencia se marca aparte, se aprueba igual en GitHub y la revisión de los agentes va después de unir. Aprueba el desarrollador (decisión 7) | Plantilla de estimación en el harness |
| 5 | 04/12/2026 | **Reemplazada por la 1.2 (decisión 1.2-B): sin check.** Un check de GitHub no deja unir un PR con etiqueta `tamaño-8`, `riesgo` o `urgencia` sin una revisión formal aprobada en GitHub por una persona, que el agente no puede dar. No cubre una estimación de menos sin etiqueta: eso lo atajan CODEOWNERS en las rutas sensibles. Es parte del núcleo | Hecho en el harness 0.5.0: check y plantilla (`plantillas/revision-formal.*`), que también corre a mano donde no hay Actions. La cuenta de GitHub del agente **se descarta en la 1.2 (decisión 1.2-A)**: el agente usa la del desarrollador |
| 6 | 04/12/2026 | Las habilidades del flujo (`proponer-cambio`, `revisar`, `cerrar-fase`, `nuevo-proyecto`) las puede arrancar el agente. Perfil guiado: un diálogo de la app pide confirmar a la persona. Perfil autónomo: sin diálogo. *Desde la 1.2: el diálogo está encendido para todos y se apaga en la máquina (`apagar dialogo-habilidades`).* La salida de `nuevo-proyecto` sigue necesitando su línea en `salida-permitida.txt` | Hecho en el harness 0.5.0 (hook `habilidades.mjs`; el perfil llega de la política, no de `ajustes-harness.txt`) |
| 7 | 04/12/2026 | **Reemplazada en parte por la 1.2 (decisión 1.2-A): sin revisión formal ni cuenta del agente; el desarrollador aprueba en el chat y une.** No hay rol de líder técnico: el desarrollador que pidió el cambio aprueba todo, en los dos perfiles. Tamaño 8, riesgo y urgencia, con revisión formal en GitHub (núcleo y check de la decisión 5); el resto, en el chat. La norma «el autor nunca aprueba su propio cambio» se ajusta: el autor es el agente y el desarrollador lo aprueba como revisor. Donde la propuesta dice «líder técnico», aprueba el desarrollador | Hecho: norma en `emba-brain/estandares/flujo-de-trabajo.md` (harness 0.5.0) y propuesta reescrita (PR #18) |
| 8 | 04/12/2026 | Se usa solo la versión publicada de Claude Code, con la actualización automática de la app; no hay chequeo de versión propio. `onFailure: "block"` pide 2.1.295 o posterior, que la versión publicada ya cumple | Que nadie fije ni desactive la actualización automática (anotarlo en la guía) |
| 9 | 04/12/2026 | El plan de Claude, quién lo paga y sus topes no son del método: los decide la empresa aparte. El método solo pide: Claude Code en la app de escritorio con actualización automática; poder instalar la política de cada perfil; cuentas que la empresa pueda dar de baja; poder ver el gasto por persona o por cambio | — |

## Método 1.2 · 04/12/2026

Lo decidió Joaquín Viscafe el 04/12/2026, en el chat de la orquestadora: cambia tres decisiones de la 1.1 y ejecuta una
cuarta. Lo construye el harness 0.6.0 (`emba-harness/CHANGELOG.md`). Los proyectos siguen con la 1.0 hasta que la 1.2
esté probada.

| # | Decisión | Palabras de Joaquín | Reemplaza | Hecho en |
| --- | --- | --- | --- | --- |
| 1.2-A | No hay cuenta de GitHub del agente. El agente trabaja con la cuenta del desarrollador. Como GitHub no deja aprobar el propio PR, la aprobación del desarrollador queda en el chat, y el desarrollador une a la rama principal él mismo | «no es la cuenta github del desarrollador nomas» | La cuenta del agente (pendiente de la decisión 5) y la parte de la 7 que pedía revisión formal en GitHub | Norma `emba-brain/estandares/flujo-de-trabajo.md` (genérica y la del brain privado); `nuevo-proyecto` |
| 1.2-B | Se quita el check `revision-formal` (tamaño 8 o 13, riesgo, urgencia). Las etiquetas de tamaño quedan como guía de estimación, sin check | «no es necesaria esta regla» | 5, y la revisión formal de la 4 y la 7 | Sin `plantillas/revision-formal.*` ni el paso de `nuevo-proyecto`; la norma lo dice |
| 1.2-C | Un solo perfil, que empieza con todo encendido. Una persona puede apagar piezas no críticas en su máquina, en `.claude/ajustes-harness.local.txt` (no va a git), sin registro en el PR. El núcleo nunca se apaga: secretos, comandos peligrosos, salida de la máquina, archivos de control y configuración de Claude Code, modo sin permisos prohibido, y unir a la rama principal solo con aprobación de una persona | «no debería ser dos perfiles, debería ser uno que inicie siempre con todo activado»; «se puede apagar localmente y ya. los demás no sabrán que pasó» | 3 (y el perfil de la 6) | `politica/managed-settings.json` única; `hooks/lib/piezas.mjs`, `piezas-sesion.mjs`, `modo-automatico.mjs`, `habilidades.mjs` |
| 1.2-D | Se ejecuta la decisión 2: el brain de empresa real va al repositorio privado `jviscafeemba/emba-brain`; el público queda con normas genéricas y ejemplos, y el harness apunta a la copia local del privado | «si hazlo» | — (ejecuta la 2) | Carpeta local `Proyectos/emba-brain` (sin remoto: lo crea Joaquín); `plantillas/settings.json` con el marketplace `emba-brain` |

**Supuesto a confirmar por Joaquín (1.2-C, modo automático).** «Todo activado» incluye el diálogo de confirmación, así
que el modo automático queda como pieza que se apaga localmente (`apagar modo-automatico`). La política única **no**
lleva `disableAutoMode`, para que cada persona lo pueda prender en su máquina; mientras la pieza está encendida, lo
bloquea el hook `modo-automatico`. Si Joaquín prefiere prohibirlo para todos, se vuelve a poner `disableAutoMode` en
la política.

**Pendiente para cumplirla:** crear el repositorio privado en GitHub y agregar el remoto; instalar la política única en
cada máquina, con las dos rutas; criterio de qué documentos del brain privado pasan de «ejemplo» a reales.

## Regla de congelamiento (19/11/2026 a 04/12/2026)

1. El método no cambia por mejoras. Solo se publica un parche (0.4.x) si una falla **bloquea** el trabajo de un
   proyecto: un hook que impide un paso legítimo sin alternativa, un script roto o un riesgo de seguridad.
2. Cada parche dice en el CHANGELOG qué falla bloqueante resuelve, con su evidencia, y lo aprueba una persona.
3. Toda otra mejora se anota abajo, con su evidencia, y **no se implementa** hasta la revisión.
4. **Revisión:** 15/01/2027, después de abrir el ciclo 2026 de ai-desempeno, con los datos de los proyectos que
   usen la 1.0 hasta entonces. De ahí sale, si corresponde, un método 1.1.

## Parches publicados

| Versión | Fecha | Falla que resuelve | Aprobó |
| --- | --- | --- | --- |
| 0.4.4 | 03/12/2026 | Seguridad: en modo automático una autorización de pruebas se aprobó sola (C-14), y la salida por `WebSearch`, artefactos y herramientas MCP no tenía control | Joaquín, 03/12/2026: «Haz lo que recomiendas» |
| 0.4.5 | 04/12/2026 | Seguridad: huecos que la propuesta 1.1 dejó para el próximo parche (herramientas de la app y acciones del navegador integrado sin control de salida, configuración de Claude Code sin proteger, línea `merge`, listas de pruebas que no se vaciaban, hooks que dejaban pasar si fallaban) | Joaquín, 04/12/2026: aprobó seguir con el parche en la sesión de análisis del método; unir el PR, con su OK en el chat |
| 0.5.0 | 04/12/2026 | Método 1.1: perfiles guiado y autónomo, piezas que se apagan a mano (solo autónomo, nunca el núcleo), skills del flujo que lanza el agente con confirmación en el guiado, check de revisión formal y norma de aprobación sin líder técnico | Joaquín, 04/12/2026: pidió construir todo de una vez; unir, con su OK en el chat |
| 0.6.0 | 04/12/2026 | Método 1.2: un solo perfil con todo encendido y piezas que se apagan en la máquina (archivo local fuera de git), modo automático como pieza, sin check de revisión formal, el agente con la cuenta del desarrollador, brain real en repositorio privado | Joaquín, 04/12/2026, en el chat de la orquestadora; unir, con su OK en el chat |
| 0.4.6 | 04/12/2026 | Seguridad: los hooks de control fallan cerrados también si no arrancan (falta Node) o salen con un error (`onFailure: "block"`, comprobado con Claude Code 2.1.330; pide 2.1.295 o posterior) | Joaquín, 04/12/2026: aprobó abrir el PR en la sesión de análisis del método; unir, con su OK en el chat |

## Mejoras anotadas para la revisión

| # | Mejora | Evidencia | Prioridad |
| --- | --- | --- | --- |
| M-01 | **Costo de la orquestadora.** Una sesión por fase (diseño y spec, implementación, cierre) con traspaso escrito, en lugar de una sesión que dura todo el cambio | C-08 corrida 2: ≈ 143 de ≈ 154 USD fueron la orquestadora; releyó 387 M de tokens de caché en 26 h. C-09 prueba una versión manual | Alta |
| M-02 | **Registro de eventos automático.** Hoy se llena a mano y mezcla tiempo activo con esperas | Piloto: 3 eventos corregidos. C-08: el tiempo activo no se pudo separar | Media |
| M-03 | **CI independiente.** Con GitHub Actions caído, la compuerta es el CI local (D-20 de ai-desempeno), que corre en la máquina de una persona | ai-desempeno desde el 16/11/2026 | Media |
| M-04 | **Pruebas sensibles a la carga de la máquina.** Límites de tiempo de Vitest con la máquina ocupada dieron rojos falsos | C-08 corrida 1 (10 pruebas cortadas) y el PR #14 | Media |
| M-05 | **Claude Design después de la mudanza.** claude.ai/design cierra el 14/12/2026 y pasa a Claude; revisar `disenar-interfaz` y el estándar de interfaz | Aviso del producto | Al ocurrir |
| M-06 | **E7 carriles y E8 aprobación sin hoja:** sin evidencia real todavía | Todos los cambios fueron secuenciales | Baja |
| M-07 | **Manual de marca de EMBA y Gabriel/GPTO:** sin él, la marca sigue pendiente en todos los proyectos | Q-004 de ai-desempeno | Depende del área dueña |
