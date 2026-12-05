// Renderiza componentes .astro no Node (Container API) e monta o HTML num DOM de teste (happy-dom).
import { getContainerRenderer } from '@astrojs/preact/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { Window } from 'happy-dom';
import type { Locale, Route } from '../../src/i18n/routes.ts';
import Page from '../../src/pages/[...slug].astro';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = any;

export async function renderToDocument(component: AnyComponent, props: Record<string, unknown>): Promise<Document> {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  const html = await container.renderToString(component, { props });
  const window = new Window({ url: 'https://example.test/calculadora-nic/' });
  window.document.write(html);
  return window.document as unknown as Document;
}

/** Página completa do site (layout + tela) para um idioma e uma rota. */
export function renderRoute(locale: Locale, route: Route): Promise<Document> {
  return renderToDocument(Page, { locale, route });
}
