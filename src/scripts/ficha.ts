/**
 * VOZ CABALLA · scripts/ficha.ts
 * Pone al día la ficha abierta: si el testimonio se ha retirado, deja de verse al momento;
 * si se acaba de publicar y aún no tiene página propia, se pinta aquí.
 */
import { fichaHtml, fichaVaciaHtml } from '../lib/plantillas';
import { archivosDelTestimonio, obtenerTestimonio, urlArchivoPublico } from '../lib/supabase-publico';
import { numeroTexto } from '../lib/testimonios';

const hueco = document.querySelector<HTMLElement>('[data-ficha]');
const generada = Boolean(hueco?.dataset.ficha);
const numero = Number(location.pathname.match(/^\/testimonio\/(\d+)\/?$/)?.[1] ?? 0);

async function poner(el: HTMLElement): Promise<void> {
  const t = await obtenerTestimonio(numero);
  if (!t) {
    el.innerHTML = fichaVaciaHtml('Testimonio no encontrado', 'Este testimonio no existe o ya no está disponible.');
    document.title = 'Testimonio no encontrado · VOZ CABALLA';
    return;
  }
  const adjuntos = (await archivosDelTestimonio(t.id)).map((a) => ({ ...a, url: urlArchivoPublico(a.ruta_publica) }));
  const nuevo = document.createElement('div');
  nuevo.innerHTML = fichaHtml(t, adjuntos);
  if (nuevo.innerHTML === el.innerHTML) return; // nada ha cambiado
  el.replaceChildren(...nuevo.childNodes);
  document.title = `${numeroTexto(t.numero_publico)} · ${t.contenido_sensible ? 'Testimonio con contenido sensible' : t.frase_destacada} · VOZ CABALLA`;
}

if (hueco && numero > 0) {
  if (!generada) hueco.innerHTML = '<p class="lista__vacia">Cargando testimonio...</p>';
  poner(hueco).catch(() => {
    if (!generada) hueco.innerHTML = fichaVaciaHtml('No hemos podido cargar este testimonio', 'Inténtalo de nuevo en unos minutos.');
  });
}
