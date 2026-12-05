/// <reference types="vitest/config" />
// getViteConfig deixa os testes renderizarem componentes .astro (Container API) com a mesma
// configuração do site (imagens, ilhas Preact).
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
  },
});
