import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

const roots = [
  { src: 'apps/api/src', container: 'modules', foundations: ['common', 'infra', 'config'], entry: /^index(\.js)?$|\.module(\.js)?$/ },
  { src: 'apps/web/src', container: 'features', foundations: ['shared'], entry: /^index(\.(js|tsx?))?$/ },
];
const errors = [];

for (const { src, container, foundations, entry } of roots) {
  const files = readdirSync(src, { recursive: true }).filter(
    (f) => /\.tsx?$/.test(f) && !f.startsWith('generated') && !/(\.spec|\.test)\./.test(f),
  );
  const deps = new Map();
  for (const file of files) {
    const from = file.split(sep);
    const owner = from[0] === container ? from[1] : null;
    for (const [, spec] of readFileSync(resolve(src, file), 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const to = relative(resolve(src), resolve(src, dirname(file), spec)).split(sep);
      if (to[0] !== container) continue;
      const target = to[1];
      if (foundations.includes(from[0])) errors.push(`${src}/${file}: ${from[0]} must not import ${container}/${target}`);
      if (owner === target) continue;
      if (to.length > 2 && !entry.test(to.slice(2).join('/'))) errors.push(`${src}/${file}: deep import ${spec}, use ${container}/${target}/index`);
      if (owner) deps.set(owner, (deps.get(owner) ?? new Set()).add(target));
    }
  }
  const visit = (node, path) => {
    if (path.includes(node)) return errors.push(`${src}: cycle ${[...path.slice(path.indexOf(node)), node].join(' -> ')}`);
    for (const next of deps.get(node) ?? []) visit(next, [...path, node]);
  };
  for (const node of deps.keys()) visit(node, []);
}

if (errors.length) {
  console.error([...new Set(errors)].join('\n'));
  process.exit(1);
}
console.log('boundaries ok');
