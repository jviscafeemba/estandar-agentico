# Cambios de emba-harness

## 0.6.1 · 28/12/2026 · el hook de secretos no se cae con corchetes

- **Error:** `bloquear-secretos.mjs` cortaba el texto por separadores antes de emparejar los corchetes. Con código como
  `s[a:b]` armaba una expresión regular inválida, se caía y, por falla cerrada, bloqueaba el comando. Frenó dos sesiones
  de ai-genesys el 28/12/2026.
- **Arreglo:** `corcheteAlcanza` lee el texto entero y prueba todos los cierres posibles de cada corchete, sin adivinar
  el del intérprete. Bloquea si alguna lectura da `.env`, `.env.local` o `secrets` con un mínimo de letras escritas tal
  cual (`LECTURAS`); el mínimo sube cuando el corchete lleva espacios. Su costo es lineal en el texto.
- **Límites nuevos:** un corchete con un espacio adentro y pocas letras del nombre a la vista (`.[e ]??`, `s[e ]*`) pasa;
  antes lo frenaba la caída. Bloquearlo frenaría código común.
- **Límites anteriores a esta versión,** con o sin corchetes: las llaves (`.e{n,x}v`, `{.env,x}`, `.env{,x}`), el nombre
  pegado a otro texto (`curl -d @.env`, `$D.env`, `-f.env`, `**/*.env`), `.env.pr*`, una barra que parte el nombre
  (`.en\v`) y un nombre hecho solo de comodines. Con un corchete que lleva un separador, la caída los frenaba.
- La falla cerrada no cambia: un error interno sigue bloqueando. Pruebas en `tests/v061.test.mjs`.

## 0.6.0 · 04/12/2026 · método 1.2: un solo perfil, sin revisión formal, brain privado

Construye el método 1.2 (`docs/metodo-1.0.md`, sección «Método 1.2»). Lo decidió Joaquín Viscafe el 04/12/2026, en el
chat de la orquestadora; unir, con su OK en el chat. Reemplaza las decisiones 3, 5 y 7 de la 1.1 y lo de la cuenta de
GitHub del agente.

- **Un solo perfil, todo encendido.** Se quitan los perfiles guiado y autónomo, `hooks/lib/perfil.mjs` y la variable
  `EMBA_PERFIL`. La lógica pasa a `hooks/lib/piezas.mjs`.
- **Piezas que se apagan en la máquina.** Línea `apagar <pieza>` en `.claude/ajustes-harness.local.txt`: no va a git
  (la plantilla de `.gitignore` lo excluye), es archivo de control (el agente no lo escribe; también en la política) y
  no queda registro en el PR. Piezas: `modo-automatico`, `dialogo-habilidades`, `pruebas-protegidas`,
  `revision-por-agente`, `chequeos-ocultos`, `diseno-y-mirada`, `carriles`, `metricas`, `lecciones`. Plantilla nueva
  `plantillas/ajustes-harness.local.txt`.
- **El archivo versionado ya no apaga.** Una línea `apagar` en `.claude/ajustes-harness.txt` se ignora y se avisa al
  empezar la sesión; los demás ajustes de ese archivo (`pruebas-desde-raiz`, `secretos-patrones-citados`…) siguen.
- **Núcleo:** secretos, comandos peligrosos, salida de la máquina, archivos de control, modo sin permisos y aprobación
  para unir. Sale `revision-formal`.
- **`perfil-sesion.mjs` pasa a `piezas-sesion.mjs`** (SessionStart): informa solo las piezas apagadas en la máquina y
  las líneas ignoradas. Ya no pide nombrarlas en el PR; las skills tampoco.
- **`habilidades.mjs`:** con `dialogo-habilidades` encendida (por defecto) la app pide confirmar las cuatro skills del
  flujo y, sin persona que vea el diálogo, se bloquea; apagada en la máquina, pasan sin diálogo.
- **Hook nuevo `modo-automatico.mjs`** (PreToolUse sobre `*`, `onFailure: "block"`): bloquea toda herramienta en modo
  `auto` salvo `apagar modo-automatico` en el archivo local, y en modo `bypassPermissions` siempre (núcleo).
- **Supuesto a confirmar por Joaquín: el modo automático.** Como «todo activado» incluye el diálogo de confirmación, el
  modo automático queda como pieza que se apaga localmente. La política única **no** lleva `disableAutoMode`, para que
  se pueda prender en la máquina; lo frena el hook de arriba. Si Joaquín prefiere que la política lo prohíba para
  todos, se agrega `disableAutoMode` y la pieza `modo-automatico` deja de tener efecto.
- **Política única** `politica/managed-settings.json` (se quitan `politica/guiado` y `politica/autonomo`): el núcleo de
  la de guiado, sin `disableAutoMode` ni `EMBA_PERFIL`, con `Edit(**/.claude/ajustes-harness.local.txt)` en `deny` y
  dos marketplaces aprobados (el del método y la copia local del brain privado).
- **Sin check `revision-formal`.** Se quitan `plantillas/revision-formal.*` y el paso de `nuevo-proyecto` que los
  instalaba. Las etiquetas de tamaño quedan como guía de estimación, sin check. `nuevo-proyecto` ya no pide la cuenta
  de GitHub del agente: el agente usa la del desarrollador, que aprueba en el chat y une él mismo.
- **Brain privado.** `plantillas/settings.json` declara dos marketplaces: `emba-local` (el harness) y `emba-brain` (la
  copia local del repositorio privado), y habilita `emba-empresa@emba-brain`. `emba-brain/` de este repositorio queda
  como ejemplo genérico; `verificar-todo.mjs` corre también el lint del privado si encuentra su copia.
- **`onFailure: "block"`, revisado.** Lo llevan los 7 hooks de `PreToolUse`, incluido el nuevo de modo automático;
  no los de `SessionStart` ni `Stop`, que no deben frenar la sesión. Efecto del nuevo: si Node falta o el hook se cae,
  se bloquea toda herramienta (antes ya se bloqueaba casi todo por `bloquear-secretos`). Probado con una entrada
  ilegible (salida 2); el caso «sin Node» sigue comprobado solo con la 2.1.330 (ver 0.4.6).
- **Pruebas:** `tests/v060.test.mjs` (29). Las de la 0.5.0 (`tests/v050.test.mjs`, perfiles y revision-formal) se
  quitan; ver la nota de la PR si el borrado quedó pendiente de una persona.

### Al subir desde 0.5.0
- Quitar la política del perfil de la máquina e instalar `politica/managed-settings.json`, con las dos rutas.
- Si un proyecto tenía `apagar …` en `.claude/ajustes-harness.txt`, moverlo al archivo local de cada persona que lo
  quiera (y agregar `.claude/ajustes-harness.local.txt` al `.gitignore`).
- Quien usaba el modo automático (perfil autónomo) escribe `apagar modo-automatico` y, si quiere,
  `apagar dialogo-habilidades` en su archivo local.
- Borrar `.github/workflows/revision-formal.yml` y `scripts/revision-formal.mjs` donde se instalaron, y quitar el
  check de la protección de la rama.
- Clonar el brain privado y actualizar `.claude/settings.json` desde la plantilla.

## 0.5.0 · 04/12/2026 · perfiles y método 1.1

Construye las decisiones 3, 5, 6 y 7 de la 1.1 (`docs/metodo-1.0.md`). Joaquín pidió construirlo todo de una vez el
04/12/2026; unir, con su OK en el chat.

- **Perfiles.** El perfil llega en `EMBA_PERFIL`, que pone la política de la máquina: `politica/guiado` (sin modo
  automático ni sin permisos) o `politica/autonomo` (con modo automático). Sin política, el harness trata a la
  persona como guiado. Lógica en `hooks/lib/perfil.mjs`.
- **Piezas que se apagan.** Línea `apagar <pieza>` en `.claude/ajustes-harness.txt`, solo en el perfil autónomo:
  pruebas-protegidas, revision-por-agente, chequeos-ocultos, diseno-y-mirada, carriles, metricas, lecciones. Los
  hooks de pruebas, carriles y métricas las respetan; las skills las leen del contexto del inicio de sesión. El núcleo
  no se apaga: una línea que lo nombra se ignora y se avisa. Con pruebas apagadas, los archivos de control siguen
  protegidos.
- **Hook nuevo `perfil-sesion.mjs` (SessionStart):** le dice al agente el perfil y las piezas apagadas.
- **Hook nuevo `habilidades.mjs` (PreToolUse sobre Skill, `onFailure: "block"`):** las cuatro skills del flujo ya no
  tienen `disable-model-invocation`; en el guiado la app pide confirmar y, sin persona que vea el diálogo, se bloquea.
- **Check `revision-formal`** (`plantillas/revision-formal.yml` y `.mjs`): no deja unir un PR con `tamaño-8`,
  `tamaño-13`, `riesgo` o `urgencia` sin una revisión aprobada de una persona distinta del autor; `riesgo` exige
  tamaño 5 o más. Donde no hay Actions se corre a mano. `nuevo-proyecto` lo instala.
- **Norma:** `emba-brain/estandares/flujo-de-trabajo.md` sin líder técnico: el agente es el autor y aprueba el
  desarrollador que pidió el cambio.
- **Sin comprobar todavía con la CLI:** que `env` de la política llegue a los hooks, y el diálogo de Skill en la app
  (el campo es `skill`, como en el esquema de la herramienta). Probarlo al instalar la primera política.

## 0.4.6 · 04/12/2026 · hooks de control que fallan cerrados

Cierra lo que la 0.4.5 dejó «sin cerrar». Joaquín Viscafe aprobó abrir el PR el 04/12/2026; unir, con su OK en el chat.

- **Falla:** si un hook de control no arrancaba (falta Node) o se caía antes de `leerEntrada` con una salida distinta
  de 2, Claude Code dejaba seguir la acción.
- **Arreglo:** los 5 hooks de `PreToolUse` llevan `"onFailure": "block"` en `hooks/hooks.json`. El de métricas
  (Stop) no: en Stop no debe frenar el turno.
- **Comprobado** con Claude Code 2.1.330 (`claude -p`, hooks en Git Bash, carpetas aisladas, 04/12/2026):

  | Caso | Sin `onFailure` | Con `"block"` |
  | --- | --- | --- |
  | El programa del hook no existe (como sin Node) | la acción pasa | se bloquea |
  | El hook sale con 1 | la acción pasa | se bloquea |

- **Efecto:** un error de programación en un hook de control ahora frena al agente en vez de dejarlo seguir sin
  control. El agente lo ve como «hook error … blocking because onFailure is "block"» y debe avisar a la persona.
- **Versión mínima de Claude Code: 2.1.295.** Sin verificar qué hace una versión anterior con la clave
  `onFailure`. Si Git Bash no está, Claude Code corre los hooks en PowerShell y bloquea igual todo lo que no sale con
  0 o 2.

## 0.4.5 · 04/12/2026 · parche de seguridad del método 1.0

Parche dentro del congelamiento, por **riesgo de seguridad** (regla 1 de `docs/metodo-1.0.md`). Cierra en código los
huecos que la propuesta 1.1 (`docs/propuesta-metodo-1.1.html`, «Lo que los hooks no cubren») dejó para «el próximo
parche». Joaquín Viscafe aprobó hacerlo el 04/12/2026; unir el PR, con su OK en el chat.

### Herramientas de la app y navegador integrado (E6)
- **Falla:** `bloquear-salida` dejaba pasar todas las herramientas de la app (`mcp__ccd_*`): activar la unión
  automática de un PR, mover la sesión a la nube, cambiar el modo de permisos (pasar a modo automático causó C-14) o
  los ajustes. Del navegador integrado solo miraba «navegar»: un script (`javascript_tool`) o un clic podían llegar a
  un sitio externo, o actuar en una pestaña que la persona tenía abierta con su sesión.
- **Arreglo:**
  - Regla `app-control`: se bloquean las herramientas de la app cuyo nombre cambia el control (`merge`, `cloud`,
    `permission`, `setting`, `remote`, `share`, `publish`, `auto`) y `start_session` fuera de la máquina (`target`
    que no es local, `host`, `repository` o `environment`). Leer (`get_`, `list_`, `read_`) y las de turno
    (`update_plan`, `wrap_up`) pasan.
  - Regla `navegador-actua`: en el navegador integrado se bloquean `javascript_tool`, `form_input`, subir archivos y
    los clics o el tecleo de `computer`, también dentro de `browser_batch`. Mirar (captura, desplazar, leer la
    página, consola, red, pestañas) pasa.
  - Las dos se habilitan con `herramienta <patrón>` en `.claude/salida-permitida.txt`, por herramienta (por ejemplo
    `herramienta mcp__Claude_Browser__computer` deja hacer clic pero no navegar afuera ni correr scripts).

### Configuración de Claude Code como archivo de control (E4)
- **Falla:** desde `.claude/settings.json`, `settings.local.json` o `.mcp.json` el agente podía apagar el plugin o
  los hooks; la tabla `.claude/carriles.yaml` decide dónde escribe cada carril.
- **Arreglo:** los cuatro se suman a `CONTROL` (`hooks/lib/reglas-v3.mjs`): ni Edit/Write ni el shell los escriben.
  La skill `nuevo-proyecto` pasa `.claude/settings.json` a «lo que escribe una persona». La política
  (`politica/managed-settings.json`) suma `carriles.yaml` y `.emba/rama-listas.txt` a sus `deny`.

### Uniones retiradas
- **Falla:** la línea `merge <rama base>` de `salida-permitida.txt` dejaba al agente unir PR a ramas que no eran la
  principal. En el método 1.1 unir lo hace siempre una persona.
- **Arreglo:** `gh pr merge` se bloquea siempre. Si la lista todavía tiene una línea `merge`, el motivo dice que se
  retiró. `bloquear-salida` ya no consulta `gh pr view` (se quita `EMBA_CONSULTAR_PR`).

### Listas de pruebas por cambio (E4)
- **Falla:** `.emba/pruebas-autorizadas.txt` y `.emba/creados-por-agente.txt` no se vaciaban al unir: una prueba
  autorizada o creada en un cambio seguía editable en los siguientes.
- **Arreglo:** `proteger-pruebas` guarda la rama de las listas en `.emba/rama-listas.txt` (archivo de control) y, si
  la rama actual es otra, vacía las dos listas y lo registra (`listas-vaciadas` en `.emba/metricas.jsonl`). Lee la
  rama de `.git/HEAD`, también en worktrees. Sin git no toca nada. Al subir desde 0.4.4 anota la rama sin vaciar.

### Hooks que fallan cerrados
- **Falla:** solo la salida 2 bloquea. Un hook que no podía leer su entrada la tomaba como vacía y dejaba pasar; uno
  que se caía con un error salía con 1 y también dejaba pasar.
- **Arreglo:** `leerEntrada` (`hooks/lib/io.mjs`) bloquea con salida 2 si la entrada no es un objeto JSON y, desde
  que se llama, convierte cualquier error no atrapado del hook en un bloqueo con motivo. El hook de métricas (Stop)
  queda tolerante: en Stop la salida 2 no deja terminar el turno.

### Queda sin cerrar
- **`onFailure: "block"` sin comprobar de punta a punta.** Claude Code 2.1.330 lo acepta en cada hook
  (`claude plugin validate`: valores `continue` o `block`; otro valor invalida el archivo). No se pudo correr la
  prueba con un hook sin Node porque la sesión de la CLI estaba vencida. No se marca en `hooks.json` hasta probarlo:
  un error del hook al importar su código (antes de `leerEntrada`), o la falta de Node, todavía dejan pasar.

### Al subir desde 0.4.4
- Si `.claude/salida-permitida.txt` tiene una línea `merge`, quitarla: ya no habilita nada.
- Si una sesión hace clic o teclea en el navegador integrado, agregar `herramienta mcp__Claude_Browser__computer`
  (y `…__form_input` o `…__javascript_tool` si hace falta).
- Si el agente escribía `.claude/settings.json`, `.mcp.json` o `.claude/carriles.yaml`, ahora lo hace una persona.

## 0.4.4 · 03/12/2026 · parche de seguridad del método 1.0

Parche dentro del congelamiento, por **riesgo de seguridad** (regla 1 de `docs/metodo-1.0.md`). Lo aprobó Joaquín
Viscafe el 03/12/2026, en el chat de la sesión de análisis del método: «Haz lo que recomiendas», sobre la revisión
independiente de la propuesta 1.1.

### Autorizar pruebas solo con una persona (E4)
- **Falla:** en C-14 de ai-desempeno (30/11/2026, tarea 0.2), en modo automático el pedido de
  `autorizar-prueba.mjs` se aprobó solo: el «preguntar» de `proteger-pruebas` lo resolvió el modo, no una persona.
  El agente quedó autorizando sus propias pruebas.
- **Arreglo:** `proteger-pruebas` pregunta solo si el modo de permisos de la sesión le muestra el diálogo a una
  persona (`default`, `acceptEdits` o `plan`). En `auto`, `bypassPermissions`, `dontAsk` o sin modo, el pedido se
  **bloquea** con la regla `autorizacion-sin-persona`, y queda registrado en `.emba/metricas.jsonl`.

### La salida no es solo el shell (E6)
- **Falla:** `bloquear-salida` miraba solo `Bash`, `PowerShell` y `WebFetch`. `WebSearch`, publicar artefactos y las
  herramientas MCP (correo, documentos, el Chrome de la persona, una terminal que no pasa por los hooks de Bash) sacaban
  datos o ejecutaban sin ningún control del método.
- **Arreglo:** el hook también mira `WebSearch`, `Artifact` y `mcp__*`.
  - Se bloquean `WebSearch`, publicar o escribir artefactos y toda herramienta MCP que no sea local.
  - Pasan las herramientas locales de la app (`mcp__ccd_*`, `mcp__visualize__*`), leer artefactos, leer la terminal y
    el navegador integrado contra `localhost`, `127.x` o `[::1]`.
  - Una persona habilita una herramienta con una línea nueva en `.claude/salida-permitida.txt`:
    `herramienta <patrón>` (por ejemplo `herramienta mcp__claude-in-chrome__*`). No afloja el shell.

### Al subir desde 0.4.3
- En modo automático, autorizar una prueba se bloquea: la persona pasa la sesión al modo normal para aprobarla, o
  agrega la prueba a `.emba/pruebas-autorizadas.txt`.
- Si una sesión usa Claude in Chrome, conectores (correo, documentos), `WebSearch` o publica artefactos, la persona
  los habilita en `.claude/salida-permitida.txt` con `herramienta <patrón>`. El navegador integrado contra la app
  local no cambia.

## Método 1.0 · 19/11/2026 · congelado

El método queda congelado en esta versión (0.4.3), sin cambios de código. Solo se publica un parche si una falla
bloquea el trabajo de un proyecto; toda otra mejora se anota en `docs/metodo-1.0.md` y se revisa el 15/01/2027.
Lo decidió Joaquín Viscafe el 19/11/2026.

## 0.4.3 · 18/11/2026

Lecciones de las dos corridas de C-08 «Interfaz» en ai-desempeno (PR #15 con 0.4.1 y PR #17 con 0.4.2). Joaquín aprobó
el alcance el 18/11/2026, con tres decisiones: tope de 3 rondas, autorizar pruebas con el diálogo de la app y el ajuste
de secretos encendido por defecto. Ya estaban resueltos en la 0.4.2 F-C08-01 (cómo subir el SHA), F-C08-02 (título del
plan), `pr-comment` y que `capturar.mjs` guarde PNG.

### Revisor de spec con tope
- **3 rondas como máximo.** Las rondas 2 y 3 revisan **solo lo corregido**: el diff contra el commit de la ronda
  anterior y lo que toca. Si quedan graves después de la 3, el revisor termina con `TOPE: <n> graves abiertos` y una
  persona decide entre tres opciones, y su decisión queda escrita en la propuesta:
  - seguir con más rondas;
  - aceptar con los graves anotados en «Riesgos»;
  - achicar el cambio.

  En las corridas, «hasta cero graves» llevó a 5 rondas en la primera y a 8 en la segunda, con unos 1,7 M de tokens.
  Las correcciones de una ronda generaban los graves de la siguiente. Va en `revisor-spec`, `proponer-cambio` y la
  plantilla de OpenSpec.

### Claude Design desde el navegador (F-C08v2-02 y 03)
- La vía principal es el navegador. La persona usa el suyo, o le pide al agente el navegador de la app con su sesión,
  con su OK y estando presente (D-22).
- `/design-sync` queda opcional. Necesita una librería compilada, que en el primer cambio con pantallas no existe, y
  su `/design-login` no se completa desde la app.
- El catálogo es para mostrar: HTML estático y capturas que se adjuntan a los prompts.
- Va en `disenar-interfaz`, `mirar-producto`, `plantillas/estilo-visual.md` y `emba-brain/estandares/interfaz.md`.

### Autorizar pruebas sin terminal (F-C08v2-05)
- El agente corre `node <harness>/scripts/autorizar-prueba.mjs <ruta>` como un comando aparte, y `proteger-pruebas`
  responde **«preguntar»**: la app le muestra el pedido a la persona, y sin su clic no corre.
- Solo vale un pedido limpio: rutas relativas dentro del proyecto, sin comodines, sin nada encadenado y sin
  redirecciones. Cualquier otra forma se bloquea. Sin persona (simulación, CI), «preguntar» equivale a bloquear.
- Se registran `autorizacion-pedida` (hook) y `autorizacion` (script) en `.emba/metricas.jsonl`. El script rechaza
  rutas fuera del proyecto.

### Secretos: patrones y heredocs, encendido por defecto
- `secretos-patrones-citados` pasa a **encendido por defecto**. Era la tercera vez que aparecía el falso positivo:
  ai-genesys, la corrida 1 de C-08 y F-C08v2-01.
- Además ignora el texto de un heredoc que va a `cat` o `tee`. Un heredoc que va a un intérprete se sigue mirando.
- `.env`, `.env.local`, `secrets/` y todo lo que no es un patrón entre comillas siguen bloqueados.
- Un proyecto vuelve al comportamiento anterior con `sin-secretos-patrones-citados` en `.claude/ajustes-harness.txt`.

### Vigilante de subagentes (F-P-14, F-C08v2-04 y 06)
- **Script nuevo `scripts/vigilar.mjs`.** La orquestadora lo corre en segundo plano sobre la carpeta del subagente, y
  termina con `SIN PROGRESO` (salida 3) cuando pasan N minutos sin archivos nuevos ni commits.
- No mata al subagente: decide la orquestadora. Va en el brief de la orquestadora.

### Capturas y reflujo (F-C08v2, D-C08v2-03)
- **`capturar.mjs` acepta `pasos` por pantalla** (`escribir`, `clic` por texto o selector, `esperarTexto`,
  `esperar`), para apps que cambian de pantalla por estado y no por ruta. Si un paso no encuentra su control, la
  captura falla en rojo con la lista de controles que sí hay.
- **Medición de reflujo:** `reflujo.json` con el desborde horizontal y los elementos que se salen. `--estricto`
  falla si hay alguno.
- Las capturas se toman al ancho pedido, sin emulación móvil. Así una página sin `<meta viewport>` no esconde un
  desborde a 400 px.
- `mirar-producto` pide mirar al menos una captura de cada pantalla antes de informarlas como buenas.

### Verificación propia de la orquestadora (D-C08v2-01 a 03)
- Antes de aceptar el verde de una implementadora, la orquestadora corre la suite completa 2 veces desde su propia
  copia. Una falla intermitente es un defecto del cambio. Va en el brief y en la plantilla de OpenSpec.

### Pila de pruebas por corrida (F-C08-03) y CI local (D-20)
- `AGENTS.md` y la plantilla de OpenSpec exigen un proyecto de Compose con nombre único por corrida, que baja solo su
  pila.
- **Plantilla nueva `plantillas/ci-local.sh`**, sacada de la de ai-desempeno: lee el harness fijado en `ci.yml`,
  verifica una copia limpia del commit exacto con su propia pila y deja el log fuera del repo.
  - Con `--comentar <PR>` pega el resultado en el PR.
  - Documenta el caso de Vitest con la máquina cargada (P-044): subir el tiempo solo en las pruebas lentas.

  `nuevo-proyecto` la instala junto con `ci.yml`.

### Al subir desde 0.4.2
- Los patrones entre comillas de `sed`, `grep`, `awk`, `perl` y `rg` y los heredocs a archivos ya no bloquean.
- Un pedido de autorización de pruebas abre el diálogo de permisos en lugar de bloquearse.
- Lo demás son documentos y scripts nuevos.

## 0.4.2 · 16/11/2026

Lecciones de la corrida 1 de C-08 «Interfaz» en ai-desempeno, que se hizo con el método 0.4.1. Todo lo automático
pasó en verde (296 pruebas de web, axe sin violaciones y 5 rondas del revisor de spec), y la persona vio la app
«horrible». La causa fue del método (F-C08-05): Claude Design solo aparecía al final, como revisión, y nadie diseñó
nada visualmente. El plan lo aprobó Joaquín el 16/11/2026.

### Diseñar antes de la spec
- **Skill nueva `disenar-interfaz`**, en el primer cambio con pantallas cuando el plan dice «Claude Design»:
  1. el agente arma el catálogo inicial con datos sintéticos y propone 2 o 3 direcciones, con prompts para
     Claude Design;
  2. la persona corre `/design-sync`, explora y elige;
  3. recién después se escriben `estilo-visual.md` y la spec.

  El agente no abre Claude Design por su cuenta.
- **`estilo-visual.md` con prueba de diseño:** una sección «Dirección visual» con el enlace al proyecto de Claude
  Design, «Dirección elegida por: persona, dd/mm/aaaa» y capturas de lo elegido. `verificar-proyecto` falla si falta
  alguna de las tres cosas, cuando hay pantallas y el plan dice «Claude Design». También falla si una captura citada
  no existe en el repo.
- **Aprobación viéndolo:**
  - la plantilla `openspec-config.yaml` no deja escribir la propuesta sin la dirección elegida, y la sección
    «Pantallas» enlaza sus capturas;
  - `proponer-cambio` muestra las capturas al pedir la aprobación;
  - `revisor-spec` pregunta «¿alguien diseñó esto visualmente?» y marca como grave un estilo que es solo una tabla de
    tokens.
- `emba-brain/estandares/interfaz.md`, `plantillas/plan.md` y `PROPUESTA-METODOLOGIA.md` describen el paso de diseño.

### Mirar el producto antes del PR
- `mirar-producto` pide la mirada de la persona **antes** de abrir el PR. En los momentos obligatorios del plan,
  cierra con ESPERA hasta su respuesta.
- **Script nuevo `scripts/capturar.mjs`:** guarda capturas PNG con Chrome o Edge sin ventana, por el protocolo
  DevTools y sin dependencias.
  - Toma pantallas, anchos y modo claro u oscuro, con cookies sintéticas para ver pantallas con sesión.
  - Solo abre `localhost`, `127.x`, `[::1]` o `file:`.

  En la corrida 1 hubo que hacerlo con un script suelto, porque ni el navegador de la app ni Playwright guardaban
  PNG.

### Menores
- **F-C08-01:** `plantillas/plan.md` explica cómo subir la versión del harness: el commit vive en el CI y, si el
  proyecto lo fija también en una prueba del método, en esa prueba. Las dos se cambian juntas, con la prueba
  autorizada.
- **F-C08-02:** `verificar-proyecto` falla si la línea 1 de `docs/plan/plan.md` no es un `# título`.
- **`bloquear-salida`:** un push o PR permitido seguido de una tubería o una redirección de su salida
  (`git push -u origin feat/x 2>&1 | tail -3`) ya no se rechaza.
- **`salida-permitida.txt`:** línea nueva `pr-comment`, para `gh pr comment` con `--body` o `--body-file` en el repo
  actual (D-20: pegar el CI en el PR). `--repo`, `--web` y comentar sin cuerpo siguen bloqueados.
- **`proteger-pruebas`:** un texto entre comillas con espacios que solo menciona una ruta de pruebas (el cuerpo de un
  PR, una nota) no bloquea. Se sigue mirando si empieza como una ruta, o si el tramo lo lee un intérprete, asigna
  variables o tiene `$( )`.
- **`bloquear-secretos` con `sed` y `grep`:** los dos falsos positivos de la corrida vienen de patrones como `.*`
  entre comillas. Los resuelve el ajuste `secretos-patrones-citados` de la 0.4.1, que un proyecto activa en
  `.claude/ajustes-harness.txt`. No se cambió la regla por defecto.

### Al subir desde 0.4.1
Con pantallas y «Claude Design» en el plan, `verificar-proyecto` exige la «Dirección visual» en `estilo-visual.md`.
Es a propósito: es la corrida en limpio de C-08.

## 0.4.1 · 16/11/2026

Dos ajustes de hooks para falsos positivos que reportó ai-genesys (13 a 16/11/2026), más Claude Design como
estándar de interfaz (abajo). Los ajustes de hooks están **apagados por defecto:** sin
`.claude/ajustes-harness.txt`, los hooks se comportan igual que en la 0.4.0. Cada proyecto los activa en ese
archivo, que escribe una persona (archivo de control: el agente no puede escribirlo). No se afloja nada más.

- **`pruebas-desde-raiz`** (`proteger-pruebas`, E4): el shell calza las rutas protegidas desde la raíz del
  proyecto, con el mismo criterio que Edit y Write. Ya no frena `git checkout --ours platform/x/tests/t.py` ni
  `sed -i … src/app/tests/t.py` (19 bloqueos en ai-genesys). Siguen bloqueados:
  - `tests/x.py`, `./tests/x.py` y `tests\x.py`;
  - la ruta absoluta del proyecto (`C:/…`, `C:\…` y `/c/…` de Git Bash).
- **`secretos-patrones-citados`** (`bloquear-secretos`): en `sed`, `grep`, `awk`, `perl` y `rg` se ignora el
  argumento del patrón si está entero entre comillas y sin `$( )` ni backticks. Ya no frenan
  `sed -i '16s/.*/…/'` ni `grep 'secrets:' compose.yaml` (8 bloqueos en ai-genesys). Siguen mirándose:
  - los archivos y las opciones con valor (`-f`, `-g`, `--include`);
  - los patrones sin comillas;
  - las demás herramientas.

  En las pruebas, 30 accesos reales siguen bloqueados y 9 patrones pasan.
- Los bloqueos en `.emba/metricas.jsonl` registran qué ajustes estaban activos (`"ajustes": [...]`).
- Plantilla `plantillas/ajustes-harness.txt`; `nuevo-proyecto` la menciona.

### Claude Design como estándar «salvo que se indique lo contrario» (Joaquín, 16/11/2026; se prueba en C-08)
- `plantillas/plan.md`: la fila «Interfaz y marca» trae «Claude Design» por defecto. Para no usarlo:
  «sin Claude Design (OK: persona, dd/mm/aaaa)». `verificar-proyecto` falla si la fila asignada no dice ninguna de
  las dos, o si dice «sin Claude Design» sin OK y fecha. Si la interfaz está fuera de alcance, no se pide.
- `plantillas/estilo-visual.md`: sección «Claude Design» con el enlace al proyecto y lo que se sincroniza (tokens,
  componentes base, pantallas de ejemplo). Sincroniza una persona con `/design-sync`, que arranca a mano y aprueba
  cada plan de archivos. El repo es la fuente de verdad.
- `emba-brain/estandares/interfaz.md`:
  - Claude Design como herramienta estándar de diseño y revisión visual;
  - regla de datos: a claude.ai solo datos sintéticos, nunca la clase «Personal». Es una salida (E6) permitida
    solo para eso;
  - aviso de la mudanza: claude.ai/design cierra el 14/12/2026 y pasa a vivir dentro de Claude.
- Skill `mirar-producto`: si el plan usa Claude Design, se revisan los componentes sincronizados. El PR suma el
  enlace y la casilla «Componentes revisados en Claude Design». Los hallazgos van aparte en `mirada.md`, para medir
  si aportan algo distinto de las capturas.
- `plantillas/openspec-config.yaml`: una tarea deja la librería de componentes lista para `/design-sync`. El agente
  prepara; la persona sincroniza.
- **Al subir desde 0.4.0:** un plan con la interfaz asignada a un cambio tiene que decir «Claude Design» o «sin
  Claude Design (OK: …)».

## 0.4.0 · 13/11/2026

Ajustes del método que salieron del piloto de ai-desempeno (reporte final del 13/11/2026, fallas F-P-03 a F-P-15 y
lección P-029: la app pasó todas sus pruebas sin ningún estilo, porque ningún RF lo pedía y nadie la vio funcionando).

### Lo que el usuario espera y nadie pide
- **Temas transversales en el plan** (`plantillas/plan.md`): interfaz y marca, accesibilidad, rendimiento y
  operación se asignan a un cambio o quedan «fuera de alcance (OK: persona, dd/mm/aaaa)». `verificar-proyecto` falla
  si una fila queda sin asignar o si el plan no tiene la sección.
- **Estilo visual** (`plantillas/estilo-visual.md`, más el estándar de empresa `emba-brain/estandares/interfaz.md`).
  `verificar-proyecto` falla si un proyecto con pantallas no tiene `docs/diseno/estilo-visual.md`.
- **Revisor de spec** (agente nuevo `revisor-spec`): suma «qué espera ver el usuario que la spec no pide», exige que
  las specs con pantallas citen el estilo y hace la última revisión contra el código real del cambio del que depende.
- **Mirada al producto** (skill nueva `mirar-producto`): la app corre, las capturas van al PR y una persona la ve
  después del primer cambio con pantallas y al cierre.
- Plantillas de `AGENTS.md` y brief: lo que ninguna spec cubre se anota como pendiente o pregunta.

### Método
- **Verificación oculta** como elemento E12 (`plantillas/verificacion-oculta.md`): se escribe antes de implementar,
  fuera del repo, y cada falla se revisa antes de contarla como defecto (F-P-13, F-P-15).
- **OpenSpec en nivel 3**: `plantillas/openspec-config.yaml` con las lecciones del piloto (pruebas autorizadas,
  `## Purpose`, sección «Pantallas», pruebas nuevas con Write). `nuevo-proyecto` la instala en nivel 3.
- `nuevo-proyecto` deja a una persona creando `.claude/protegidos.txt` y `.claude/salida-permitida.txt` (F-P-12).

### Hooks
- `bloquear-salida`:
  - **loopback:** `curl`, `wget` e `Invoke-WebRequest` pasan si todas sus URL son `localhost`, `127.x.x.x` o `[::1]`,
    sin proxy, `--resolve`, `--connect-to`, archivos de configuración ni subcomandos;
  - **lista de salida** `.claude/salida-permitida.txt` (la escribe una persona) para push a ramas que no son
    `main` ni `master` y `gh pr create` en el repo actual (F-P-03). Unir, forzar, borrar ramas y otros repos siguen
    bloqueados.
- `proteger-pruebas` lee el comando tramo por tramo y mira el destino de cada redirección: un comando que solo nombra
  la carpeta de pruebas ya no se bloquea (F-P-04, 41 de los 56 bloqueos del piloto). Su mensaje dice que crear
  pruebas nuevas con Write está permitido (F-P-09).
- `.claude/salida-permitida.txt` es archivo de control: el agente no puede escribirlo.

### Ajustes del 16/11/2026 (OK de Joaquín, pedido de la orquestadora de ai-desempeno)
- **`proteger-pruebas`:** copiar o mover **desde** una carpeta de pruebas ya no se bloquea. En `cp`, `mv` y
  `Copy-Item` solo cuenta el destino; si no se puede leer con certeza, se mira el tramo entero.
- **`bloquear-secretos`:** `.env.sample` se puede leer, igual que `.env.example`. `.env`, `.env.local` y `secrets/`
  siguen bloqueados. P-019 no lo frenaba el hook, sino la regla «nunca `.env*`» de las instrucciones.
- **`bloquear-salida` mira lo que se ejecuta, no el texto.** Ya no cuentan:
  - un argumento entre comillas con espacios (mensaje de commit, cuerpo de PR);
  - el cuerpo de un heredoc que va a `cat` o `tee`.

  Falla cerrada: con un intérprete o envoltorio (`bash -c`, `sudo`, `node -e`), una asignación de variables o
  `$( )`, se mira el tramo entero. Además:
  - corrige un hueco propio de esta versión: el cuerpo de un heredoc dirigido a un intérprete
    (`bash <<EOF … git push … EOF`) se quitaba y no se miraba;
  - `git.exe push` y `gh.exe` también cuentan.
- **Uniones con alcance:** nueva línea `merge <rama base>` en `.claude/salida-permitida.txt`. `gh pr merge` pasa
  solo si se cumplen las dos condiciones:
  - la base del PR es esa rama, y nunca `main` ni `master` (aunque estén en la lista);
  - todos sus checks de CI pasaron. Sin checks, no se une.

  El hook lo lee con `gh pr view` (solo lectura); si no puede leerlo, bloquea. `--admin`, `--auto` y `--repo`
  siguen bloqueados.

### Scripts y skills
- `verificar-proyecto`:
  - la trazabilidad lee pytest (`test_*.py`, `*_test.py`) y `.spec`/`.tsx` (F-P-05). Sobre ai-desempeno da 41/44,
    el mismo conteo manual del piloto;
  - ignora `.claude/` (worktrees de agentes), entornos de Python y builds;
  - avisa si hay pruebas fuera de `tests/` sin `.claude/protegidos.txt`.
- `verificar` se puede invocar desde el agente (F-P-10).

### Al subir desde 0.3.3
`verificar-proyecto` puede empezar a fallar en dos casos:
- un proyecto con pantallas sin `docs/diseno/estilo-visual.md`;
- un `docs/plan/plan.md` sin la sección de temas transversales.

Los dos son a propósito. En ai-desempeno los resuelven el RNF de interfaz y C-08.

### Queda para 0.5
- El vigilante de progreso de las implementadoras (F-P-14, recomendación 7.4 del reporte).

## 0.3.3-sim

Versión de la simulación del método v2 y del piloto de ai-desempeno (commit `3193f0f`).
