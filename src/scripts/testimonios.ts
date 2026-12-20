/**
 * VOZ CABALLA · scripts/testimonios.ts
 * Página de Testimonios: búsqueda en vivo, categorías y «Ver más testimonios...»
 * sin recargar la página. Pregunta directamente a la base de datos (solo lo publicado).
 */
import { listaHtml } from '../lib/plantillas';
import { SITIO } from '../lib/sitio';
import { buscarTestimonios } from '../lib/supabase-publico';

const raiz = document.querySelector<HTMLElement>('[data-testimonios]');
if (raiz) iniciar(raiz);

function iniciar(raiz: HTMLElement): void {
  const lista = raiz.querySelector<HTMLElement>('[data-lista]')!;
  const formulario = raiz.querySelector<HTMLFormElement>('[data-buscador]')!;
  const campo = formulario.querySelector<HTMLInputElement>('input[name="q"]')!;
  const resumen = raiz.querySelector<HTMLElement>('[data-resumen]');
  const columna = lista.parentElement!;
  const chips = Array.from(raiz.querySelectorAll<HTMLAnchorElement>('.chip[data-categoria]'));

  let categoria = new URLSearchParams(location.search).get('categoria') ?? '';
  let pagina = 1;
  let pedido = 0; // para ignorar respuestas viejas si se teclea rápido
  let espera: number | undefined;

  const consulta = (extra: Record<string, string> = {}): URLSearchParams => {
    const p = new URLSearchParams();
    if (campo.value.trim()) p.set('q', campo.value.trim());
    if (categoria) p.set('categoria', categoria);
    for (const [k, v] of Object.entries(extra)) p.set(k, v);
    return p;
  };

  function actualizarEnlaces(): void {
    chips.forEach((chip) => {
      const activa = chip.dataset.categoria === categoria;
      chip.toggleAttribute('aria-current', activa);
      if (activa) chip.setAttribute('aria-current', 'true');
      const p = new URLSearchParams();
      if (campo.value.trim()) p.set('q', campo.value.trim());
      if (!activa && chip.dataset.categoria) p.set('categoria', chip.dataset.categoria);
      chip.href = '/testimonios' + (p.toString() ? '?' + p : '');
    });
    const texto = consulta().toString();
    try {
      history.replaceState(null, '', '/testimonios' + (texto ? '?' + texto : ''));
    } catch {
      /* si el navegador no deja cambiar la dirección, la búsqueda funciona igual */
    }
  }

  function botonVerMas(): HTMLAnchorElement | null {
    return raiz!.querySelector<HTMLAnchorElement>('[data-ver-mas]');
  }

  function ponerVerMas(hayMas: boolean): void {
    let boton = botonVerMas();
    if (!hayMas) {
      boton?.remove();
      return;
    }
    if (!boton) {
      boton = document.createElement('a');
      boton.className = 'ver-mas';
      boton.setAttribute('data-ver-mas', '');
      boton.textContent = 'Ver más testimonios...';
      columna.append(boton);
    }
    boton.removeAttribute('aria-busy'); // si no, solo se podía pulsar una vez
    boton.href = '/testimonios?' + consulta({ pagina: String(pagina + 1) });
  }

  async function cargar(reemplazar: boolean, inicial = false): Promise<void> {
    const mio = ++pedido;
    if (reemplazar) pagina = 1;
    else pagina += 1;
    const boton = botonVerMas();
    boton?.setAttribute('aria-busy', 'true');
    try {
      const r = await buscarTestimonios({
        q: campo.value.trim().slice(0, 80), categoria,
        desde: (pagina - 1) * SITIO.porPagina, limite: SITIO.porPagina,
      });
      const datos = { html: listaHtml(r.items), hayMas: pagina * SITIO.porPagina < r.total, total: r.total };
      if (mio !== pedido) return;

      if (reemplazar) {
        lista.innerHTML =
          datos.html.trim() ||
          `<p class="lista__vacia">${campo.value.trim() || categoria ? 'No hay testimonios que coincidan con tu búsqueda.' : 'Todavía no hay testimonios publicados.'}</p>`;
      } else {
        lista.insertAdjacentHTML('beforeend', datos.html);
      }
      ponerVerMas(Boolean(datos.hayMas));
      if (resumen && datos.total !== undefined) {
        resumen.textContent = `${datos.total} ${datos.total === 1 ? 'testimonio' : 'testimonios'}`;
      }
      actualizarEnlaces();
    } catch {
      if (mio !== pedido) return;
      if (!reemplazar) pagina -= 1;
      botonVerMas()?.removeAttribute('aria-busy');
      if (reemplazar && !inicial) lista.innerHTML = '<p class="lista__vacia">No hemos podido cargar los testimonios. Inténtalo de nuevo.</p>';
    }
  }

  // Al abrir: filtros de la dirección y lista al día
  const inicio = new URLSearchParams(location.search);
  campo.value = (inicio.get('q') ?? '').slice(0, 80);
  void cargar(true, !campo.value && !categoria);

  // Búsqueda en vivo (espera un momento a que termines de escribir)
  campo.addEventListener('input', () => {
    window.clearTimeout(espera);
    espera = window.setTimeout(() => void cargar(true), 350);
  });
  formulario.addEventListener('submit', (e) => {
    e.preventDefault();
    window.clearTimeout(espera);
    void cargar(true);
  });

  // Categorías: un clic filtra; otro clic sobre la misma quita el filtro
  raiz.addEventListener('click', (e) => {
    // «.chip» es imprescindible: el botón de compartir también lleva data-categoria
    const chip = (e.target as HTMLElement).closest<HTMLAnchorElement>('.chip[data-categoria]');
    if (chip) {
      e.preventDefault();
      categoria = chip.dataset.categoria === categoria ? '' : (chip.dataset.categoria ?? '');
      void cargar(true);
      return;
    }
    const verMas = (e.target as HTMLElement).closest<HTMLAnchorElement>('[data-ver-mas]');
    if (verMas) {
      e.preventDefault();
      void cargar(false);
    }
  });
}
