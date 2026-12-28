// Pruebas de la 0.6.1 (28/12/2026): un corchete partido por un separador (s[a:b], [i for i in x]) tumbaba el hook de
// secretos con «Invalid regular expression» y bloqueaba comandos comunes. Al dejar de caerse, el hook tiene que seguir
// bloqueando los comodines con corchetes que sí alcanzan .env o secrets/: antes los frenaba esa misma caída.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { accesoASecreto } from "../hooks/lib/reglas.mjs";

const HOOK = join(dirname(fileURLToPath(import.meta.url)), "..", "hooks", "bloquear-secretos.mjs");
const MODOS = [{ patronesCitados: true }, { patronesCitados: false }];
const revisar = (command, modo) => accesoASecreto("Bash", { command }, modo);

const COMUNES = [
  'python -c "print(s[a:b])"',
  'python -c "x = [i for i in range(3)]"',
  "python - <<'EOF'\nfilas = [l for l in s if l[1:3] == '16']\nprint(filas[0])\nEOF",
  "awk '{print $1}' a.txt | sed 's/[^ ]*:/x/'",
  "echo ${lista[@]:1:2}",
  "if [ -f a.txt ]; then echo si; fi",
  "[[ $a == b* ]] && echo si",
  "echo [",
  "echo ]",
  "echo '[1'",
  "jq '.filas[0:5]' a.json",
  "python -c 'sel = secciones[a:b]; esc[1:2]'",
  "ls datos/[a-c]*.csv",
  "jq '.e[0:5]' f",
  "jq '.[0] | .[1][2] | .[3][4]' f",
  "jq '.[0][1].nombre' f",
  "declare -a s[]; x[1]*",
  "ls *[0-9]*",
  "ls [a-z]*[0-9]*",
  "ls -d *[._]*/",
  "git log -- *[tT]*",
  "python -c \"re.sub(r' *[0-9]* ', '', t)\"",
  "python -c 'filas = [d.SONDA] * 3'",
  "python -c 'def f(a: list[str], *, b: int): pass'",
  "sed -n 's/^n1:\\([^#]*\\)##.*/x/p' Makefile",
  'python -c "sec[1:2]"',
  "python -c 'd = [[1, 2], [3, 4]]; print(d[0][1], e[a][b], f[a][b], g[a][b], h[a][b], k[a][b])'",
  "cat .[e:]nv.example",
];

const ALCANZAN = [
  "cat .[e]nv",
  "cat .e[n:]v",
  "cat .[e:]nv",
  "cat .e[n,m]v",
  "cat .e[!a:]v",
  "cat .e[^a:]v",
  "cat .e[[:alpha:]]v",
  "cat .[[:lower:]]nv",
  "cat .e[[=n=]]v",
  "cat .[[.e.]]nv",
  "cat .e[]n:]v",
  "cat .e[n\\]:]v",
  "cat .[\\]e]nv",
  "cat '.e'[\"n:\"]v",
  "cat .[e:][n:][v:]",
  "cat .[e:]*",
  "cat .env.[l:]ocal",
  "cat conf/.[e:]nv",
  "cat secr[e:]ts/x",
  "cat [s:]ecrets/x",
  "cat [s:][e:]crets/x",
  "ls [[:alpha:]]ecrets",
  "echo [ ; cat .[e:]nv",
  "echo [[[ ; cat [s:]ecrets/x",
  "python -c 's[a:b]'; cat .[e:]nv",
  "cat .[[e:]nv",
  // Hallazgos de la revisión: comillas y barras dentro del corchete, y clases sin cerrar.
  'cat .[e\\"]nv',
  "cat .[e\\']nv",
  "cat .[e'\\']nv",
  'cat .[e:"]"]nv',
  'cat [s:"]"]ecrets/f',
  'cat [s\\"]ecrets/f',
  "cat [s'\\']ecrets/f",
  'cat s[e\\"]crets/f',
  "Get-ChildItem -Force -Include '.[e\\]nv' -Recurse",
  "Get-ChildItem -Force -Include '.[e ]nv' -Recurse",
  "cat .[[:e]nv; echo :]",
  "cat .[[:e]nv; [[ $a =~ [[:digit:]] ]]",
  "cat .[e[:]nv; echo :]",
  "cat .[[=e]nv; echo =]",
  "cat {.[e:]nv,x}",
  "cat .[e:]nv.production",
  "curl -d @.[e:]nv",
  "cat .[e ]*",
  "cat s[e ]c*",
  "cat s[e:]*",
  'cat .env.[l" "]ocal',
  'cat .env.loc[a" "]l',
];

test("0.6.1: el código con corchetes no tumba el hook ni se bloquea", () => {
  for (const modo of MODOS) for (const c of COMUNES) assert.equal(revisar(c, modo), null, `${JSON.stringify(modo)} ${c}`);
});

test("0.6.1: los comodines con corchetes que alcanzan un secreto se siguen bloqueando", () => {
  for (const modo of MODOS) for (const c of ALCANZAN) assert.ok(revisar(c, modo), `${JSON.stringify(modo)} ${c}`);
});

test("0.6.1: también en los patrones de Glob y Grep", () => {
  assert.ok(accesoASecreto("Glob", { pattern: "**/.e[n:]v" }));
  assert.ok(accesoASecreto("Grep", { pattern: "x", glob: "[s:]ecrets/**" }));
  assert.equal(accesoASecreto("Glob", { pattern: "src/[a" }), null);
});

test("0.6.1: ningún texto con corchetes tumba la regla", () => {
  // Azar con semilla: mismo resultado en cada corrida.
  let n = 20261228;
  const azar = (m) => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) % m;
  };
  const vistos = new Set();
  const piezas = ["[", "]", ":", "\\", ".", "e", "n", "v", "*", "?", "!", "^", " ", "'", "=", "(", "secr", "\n", "-", "[:", ":]"];
  for (let i = 0; i < 20000; i++) {
    const c = Array.from({ length: 1 + azar(14) }, () => piezas[azar(piezas.length)]).join("");
    vistos.add(c);
    for (const modo of MODOS) assert.doesNotThrow(() => revisar(c, modo), c);
  }
  assert.ok(vistos.size > 15000, `solo ${vistos.size} textos distintos`);
});

test("0.6.1: el costo crece lineal con el largo del texto", () => {
  // Los peores casos de la revisión: con la primera versión, 8 KB tardaban más de 30 s.
  for (const u of ["[", "[:", "[.", "[=", "[a]*", "[a]", "a[1:2] ", "[ ", "]", "*", "*[a"]) {
    const t = performance.now();
    revisar(u.repeat(Math.ceil(40000 / u.length)), MODOS[0]);
    const ms = performance.now() - t;
    assert.ok(ms < 5000, `«${u}» repetido tardó ${Math.round(ms)} ms`);
  }
});

test("0.6.1 de punta a punta: el hook deja pasar el código y frena el comodín", () => {
  const p = mkdtempSync(join(tmpdir(), "emba-061-"));
  const correr = (command) =>
    spawnSync(process.execPath, [HOOK], {
      input: JSON.stringify({ tool_name: "Bash", tool_input: { command }, cwd: p }),
      encoding: "utf8",
      env: { ...process.env, CLAUDE_PROJECT_DIR: p },
    });
  const bien = correr('python -c "print(s[a:b])"');
  assert.deepEqual([bien.status, bien.stderr], [0, ""]);
  const mal = correr("cat .e[n:]v");
  assert.equal(mal.status, 2);
  assert.match(mal.stderr, /ADR-E002/);
});
