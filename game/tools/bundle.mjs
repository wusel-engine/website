// SPDX-License-Identifier: GPL-3.0-or-later
// Puts the modules into one file for the site, which serves every file under a name of its own:  deno run -A tools/bundle.mjs
// Each module becomes a function that gives back what it exports; nothing else is changed but comments and spaces at the line's start.
const base = new URL('../', import.meta.url), read = f => Deno.readTextFileSync(new URL(f, base));
const done = new Map(), parts = [];
function add(file) {
  if (done.has(file)) return done.get(file);
  const name = '$' + file.replace(/\W/g, '_').replace(/_js$/, '');
  done.set(file, name);
  const names = [];
  let text = read(file).replace(/^import (.+?) from '\.\/(.+?)';$/gm, (_, what, from) => `const ${what.replace(/^\* as /, '').replaceAll(' as ', ': ')} = ${add(from)};`);
  if (/^import /m.test(text)) throw new Error('an import that is not understood in ' + file);
  text = text.replace(/^export (async function|function|class|const) (.+)$/gm, (_, kind, rest) => {
    if (kind !== 'const') names.push(rest.match(/^\w+/)[0]);
    else {                                             // const A = 1, B = 2: the names before each = that is in no bracket
      let deep = 0, last = '', quote = '';
      const own = rest.replace(/ \/\/ .*$/, '');
      names.push(own.match(/^\w+/)[0]);
      for (let i = 0; i < own.length; i++) {
        const c = own[i];
        if (quote) { if (c === quote) quote = ''; continue; }
        if (`'"\``.includes(c)) quote = c; else if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) deep--;
        else if (c === ',' && !deep) { const m = own.slice(i).match(/^,\s*(\w+)\s*=(?!=|>)/); if (m) names.push(m[1]); }
        last = c;
      }
      if (deep && last === undefined) throw new Error(file);
    }
    return `${kind} ${rest}`;
  });
  if (/^export /m.test(text)) throw new Error('an export that is not understood in ' + file);
  text = text.split('\n').filter(l => !/^\s*(\/\/|\/\*\*.*\*\/\s*$)/.test(l)).map(l => l.replace(/^ +/, '')).filter(Boolean).join('\n');
  parts.push(`const ${name} = (() => {\n${text}\nreturn { ${[...new Set(names)].join(', ')} };\n})();`);
  return name;
}
add('play.js');
Deno.mkdirSync(new URL('dist/', base), { recursive: true });
Deno.writeTextFileSync(new URL('dist/play.js', base), `// SPDX-License-Identifier: GPL-3.0-or-later\n// Made by game/tools/bundle.mjs from the modules in game/.\n${parts.join('\n')}\n`);
Deno.copyFileSync(new URL('play.css', base), new URL('dist/play.css', base));
let all = 0;
for (const e of [...Deno.readDirSync(new URL('dist/', base))].sort((a, b) => a.name < b.name ? -1 : 1)) {
  const b = Deno.readFileSync(new URL('dist/' + e.name, base));
  let n = b.length;
  if (/\.(js|css)$/.test(e.name)) n = (await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).bytes()).length;
  if (!e.name.endsWith('.webp')) all += n;
  console.log(e.name.padEnd(18), (b.length / 1024).toFixed(0).padStart(5), 'kB', (n / 1024).toFixed(0).padStart(5), 'kB packed');
}
console.log('a visit (AVIF)', (all / 1024).toFixed(0), 'kB');
