// Roda depois do astro build. Verifica no dist/:
//  - todo link/recurso interno (href, src, srcset) aponta para um arquivo que existe;
//  - toda página tem um seletor de idioma que leva a uma página existente, e o seletor dessa
//    página aponta de volta (pares pt <-> en).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = join(process.cwd(), 'dist');
const BASE = '/calculadora-nic/';

function htmlFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) htmlFiles(path, out);
    else if (entry.name.endsWith('.html')) out.push(path);
  }
  return out;
}

/** URL interna (/calculadora-nic/...) -> arquivo no dist, ou null se não existir. */
function resolve(url: string): string | null {
  const clean = decodeURI(url.split('#')[0]!.split('?')[0]!);
  if (!clean.startsWith(BASE)) return null;
  const rel = clean.slice(BASE.length);
  const path = join(DIST, rel);
  if (existsSync(path) && statSync(path).isDirectory()) {
    const index = join(path, 'index.html');
    return existsSync(index) ? index : null;
  }
  return existsSync(path) ? path : null;
}

/** Página (arquivo) -> URL pública. */
function pageUrl(file: string): string {
  return BASE + relative(DIST, file).replace(/index\.html$/, '');
}

const problems: string[] = [];
const switches = new Map<string, string>();
const files = htmlFiles(DIST);

for (const file of files) {
  const html = readFileSync(file, 'utf8');
  const url = pageUrl(file);
  const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]!);
  const srcsets = [...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((m) =>
    m[1]!.split(',').map((part) => part.trim().split(/\s+/)[0]!),
  );
  for (const ref of [...refs, ...srcsets]) {
    if (/^(https?:|mailto:|data:|#)/.test(ref)) continue;
    if (!ref.startsWith('/')) {
      problems.push(`${url}: link relativo não suportado "${ref}"`);
      continue;
    }
    if (!ref.startsWith(BASE)) {
      problems.push(`${url}: link fora do base ${BASE}: "${ref}"`);
      continue;
    }
    if (!resolve(ref)) problems.push(`${url}: link quebrado "${ref}"`);
  }

  const langLinks = [...html.matchAll(/<a\b[^>]*\bdata-lang-switch\b[^>]*>/g)];
  const target = langLinks[0]?.[0].match(/\shref="([^"]+)"/)?.[1];
  if (langLinks.length !== 1 || !target) problems.push(`${url}: esperado exatamente um seletor de idioma`);
  else switches.set(url, target);
}

for (const [url, target] of switches) {
  if (target === url) problems.push(`${url}: o seletor de idioma aponta para a própria página`);
  else if (switches.get(target) !== url) problems.push(`${url}: o seletor leva a ${target}, que não aponta de volta`);
}

if (files.length === 0) problems.push('nenhuma página HTML em dist/ (rode o build antes)');

if (problems.length > 0) {
  console.error(`\nVerificação de links FALHOU:\n${problems.map((p) => `  - ${p}`).join('\n')}\n`);
  process.exit(1);
}
console.log(`Verificação de links OK (${files.length} páginas, seletores de idioma em pares).`);
