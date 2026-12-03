// Uso:
//   node scripts/check-data.ts            verifica todos os arquivos da árvore (CI e build)
//   node scripts/check-data.ts --staged   verifica só os arquivos em stage (pre-commit)
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { checkPaths, formatViolations } from './data-guard.ts';

const IGNORED_DIRS = new Set(['.git', 'node_modules', 'dist', '.astro']);

function walk(root: string, dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) walk(root, join(dir, entry.name), out);
    } else {
      out.push(relative(root, join(dir, entry.name)));
    }
  }
}

function stagedFiles(): string[] {
  const output = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z'], {
    encoding: 'utf8',
  });
  return output.split('\0').filter(Boolean);
}

const root = process.cwd();
const staged = process.argv.includes('--staged');
const files = staged ? stagedFiles() : (() => {
  const all: string[] = [];
  walk(root, root, all);
  return all;
})();

const violations = checkPaths(files);
if (violations.length > 0) {
  console.error('\nVerificação de dados FALHOU. Arquivos rejeitados:\n');
  console.error(formatViolations(violations));
  console.error(
    '\nEste repositório é público. Remova os arquivos acima' +
      (staged ? ' do stage (git restore --staged <arquivo>)' : '') +
      '. Veja a seção "Privacidade" do README.\n',
  );
  process.exit(1);
}
console.log(`Verificação de dados OK (${files.length} arquivo(s) verificados${staged ? ' em stage' : ''}).`);
