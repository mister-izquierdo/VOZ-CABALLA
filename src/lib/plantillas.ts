/**
 * VOZ CABALLA · lib/plantillas.ts
 * Genera el HTML de las fichas de la lista. Lo usan la página de Testimonios y el
 * endpoint que carga más fichas, así las dos salen siempre idénticas.
 * Todo el texto de las personas pasa por esc() para que nunca se pueda inyectar código.
 */
import {
  type ArchivoPublico, type TestimonioPublico,
  esc, etiquetaCategoria, extracto, fechaCorta, numeroTexto, rutaFicha, variableColor,
} from './testimonios';

/** Avión de papel de tu diseño (vectorizado). El dibujo está definido una vez en Layout.astro. */
export const ICONO_COMPARTIR = `<svg class="icono-compartir" viewBox="0 0 96.40 88.10" aria-hidden="true" focusable="false"><use href="#icono-avion"></use></svg>`;

/** Atributos data-* que necesita el panel de compartir para generar la imagen y los enlaces. */
export function atributosCompartir(t: TestimonioPublico, imagenes: string[] = []): string {
  const sensible = t.contenido_sensible;
  const datos: Record<string, string> = {
    numero: numeroTexto(t.numero_publico),
    url: rutaFicha(t.numero_publico),
    fecha: fechaCorta(t.publicado_en),
    categoria: etiquetaCategoria(t.categoria, t.categoria_otra),
    color: variableColor(t.categoria),
    autor: t.nombre_publico,
    // En contenido sensible no se incluye el texto en ningún sitio de la lista
    frase: sensible ? '' : t.frase_destacada,
    texto: sensible ? '' : t.testimonio,
    sensible: sensible ? 'si' : 'no',
    documentacion: t.estado_documental,
  };
  if (imagenes.length) datos.imagenes = JSON.stringify(imagenes);
  return Object.entries(datos).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
}

export function botonCompartirHtml(t: TestimonioPublico, imagenes: string[] = []): string {
  const num = numeroTexto(t.numero_publico);
  return `<button type="button" class="btn-compartir" data-compartir aria-label="Compartir testimonio ${esc(num)}" ${atributosCompartir(t, imagenes)}>${ICONO_COMPARTIR}</button>`;
}

/** Ficha resumida de la lista. */
export function tarjetaHtml(t: TestimonioPublico): string {
  const num = numeroTexto(t.numero_publico);
  const etiqueta = etiquetaCategoria(t.categoria, t.categoria_otra);
  const sensible = t.contenido_sensible;

  const etiquetas =
    `<span class="etiqueta etiqueta--cat" style="--cat: var(${esc(variableColor(t.categoria))})">${esc(etiqueta)}</span>` +
    (sensible ? `<span class="etiqueta etiqueta--sensible">Contenido sensible</span>` : '');

  const titulo = sensible ? 'Contenido sensible' : t.frase_destacada;
  const cuerpo = sensible
    ? 'Este testimonio contiene contenido sensible. Ábrelo con precaución.'
    : extracto(t.testimonio, 110);

  return `<article class="tarjeta" data-numero="${esc(String(t.numero_publico))}">
  <div class="tarjeta__cabecera">
    <p class="tarjeta__meta">${esc(num)} · ${esc(fechaCorta(t.publicado_en))}</p>
    ${botonCompartirHtml(t)}
  </div>
  <p class="tarjeta__etiquetas">${etiquetas}</p>
  <h2 class="tarjeta__frase"><a class="tarjeta__enlace" href="${rutaFicha(t.numero_publico)}">${esc(titulo)}</a></h2>
  <p class="tarjeta__autor">${esc(t.nombre_publico)}</p>
  <p class="tarjeta__extracto">${esc(cuerpo)} <span class="tarjeta__mas">más</span></p>
</article>`;
}

export function listaHtml(items: TestimonioPublico[]): string {
  return items.map(tarjetaHtml).join('\n');
}

/** Ficha completa de un testimonio. */
export function fichaHtml(t: TestimonioPublico, adjuntos: (ArchivoPublico & { url: string })[]): string {
  const num = esc(numeroTexto(t.numero_publico));
  const sensible = t.contenido_sensible;
  const revisada = t.estado_documental === 'documentacion_revisada';
  const imagenes = adjuntos.filter((a) => a.tipo_mime.startsWith('image/')).map((a) => a.url).slice(0, 4);
  const cabeza = `<h1 class="ficha__frase">${esc(t.frase_destacada)}</h1>
<p class="ficha__autor">${esc(t.nombre_publico)}</p>`;
  const relato = `<h2 class="sr-only">Testimonio</h2>
<p class="ficha__texto">${esc(t.testimonio)}</p>
<h2 class="sr-only">¿Qué consecuencias sigue sufriendo?</h2>
<p class="ficha__texto">${esc(t.consecuencias)}</p>`;
  const miniaturas = adjuntos.map((a, i) => {
    const u = esc(a.url);
    if (a.tipo_mime.startsWith('image/')) {
      return `<li><button type="button" class="miniatura" data-visor data-tipo="imagen" data-src="${u}" aria-label="Ver imagen ${i + 1} en pantalla completa"><img src="${u}" alt="Archivo adjunto ${i + 1} del testimonio ${num}" loading="lazy" decoding="async"></button></li>`;
    }
    if (a.tipo_mime.startsWith('video/')) {
      return `<li><button type="button" class="miniatura miniatura--video" data-visor data-tipo="video" data-src="${u}" aria-label="Reproducir vídeo ${i + 1}"><video src="${u}#t=0.1" preload="metadata" muted playsinline tabindex="-1"></video><span class="miniatura__play" aria-hidden="true"></span></button></li>`;
    }
    if (a.tipo_mime === 'application/pdf') {
      return `<li><a class="miniatura miniatura--pdf" href="${u}" target="_blank" rel="noopener noreferrer" aria-label="Abrir documento PDF ${i + 1}"><span>PDF</span></a></li>`;
    }
    return '';
  }).join('');
  return `<article class="ficha">
<div class="ficha__cabecera">
<p class="ficha__meta">${num} · <time datetime="${esc(t.publicado_en)}">${esc(fechaCorta(t.publicado_en))}</time></p>
${botonCompartirHtml(t, imagenes)}
</div>
<p class="ficha__etiquetas"><span class="etiqueta etiqueta--cat" style="--cat: var(${esc(variableColor(t.categoria))})">${esc(etiquetaCategoria(t.categoria, t.categoria_otra))}</span>${sensible ? ' <span class="etiqueta etiqueta--sensible">Contenido sensible</span>' : ''}</p>
${sensible
    ? `<details class="ficha__sensible"><summary>Este testimonio contiene contenido sensible. Pulsa para leerlo con precaución.</summary>${cabeza}${relato}</details>`
    : `${cabeza}<hr class="ficha__linea">${relato}`}
${miniaturas ? `<hr class="ficha__linea"><h2 class="ficha__apartado">Archivos</h2><ul class="miniaturas">${miniaturas}</ul>` : ''}
<hr class="ficha__linea">
<p class="ficha__documentacion">${revisada ? '<span class="sello sello--revisada">Documentación revisada</span>' : '<span class="sello sello--sin">Sin documentación aportada</span>'}</p>
<p class="ficha__nota">${revisada
    ? 'El equipo ha comprobado que los documentos aportados parecen coherentes con el relato. No es una verificación judicial de los hechos.'
    : 'Este testimonio se publica sin documentación aportada. Es el relato de la persona y no una verificación judicial de los hechos.'} VOZ CABALLA no es un canal oficial de denuncias.</p>
</article>`;
}

export function fichaVaciaHtml(titulo: string, texto: string): string {
  return `<div class="ficha ficha--vacia"><h1 class="ficha__frase">${esc(titulo)}</h1><p class="ficha__texto">${esc(texto)}</p></div>`;
}
