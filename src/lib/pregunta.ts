// Algunas preguntas del banco traen una ayuda en HTML dentro del mismo texto,
// por ejemplo:
//   "¿...posición competitiva (P25/P50/P75)?<br><span ...>P25 = ...</span>"
// Esto separa el enunciado limpio de esa ayuda y quita las etiquetas, para no
// mostrar HTML crudo en pantalla. Lo usan la encuesta y la vista de resultados.
export function limpiarTexto(texto: string): {
  pregunta: string;
  extra: string | null;
} {
  const i = texto.search(/<[a-z/!]/i);
  if (i === -1) return { pregunta: texto, extra: null };
  const pregunta = texto.slice(0, i).trim();
  const extra = texto
    .slice(i)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return { pregunta: pregunta || texto, extra: extra || null };
}
