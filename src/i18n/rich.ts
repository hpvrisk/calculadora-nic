// Negrito no estilo do app de referência: "**texto**". Devolve os trechos, para o componente
// renderizar com <strong> sem usar HTML cru.
export type RichPart = { text: string; bold: boolean };

export function richParts(text: string): RichPart[] {
  return text
    .split('**')
    .map((part, index) => ({ text: part, bold: index % 2 === 1 }))
    .filter((part) => part.text !== '');
}
