/** barraEspacio.js — La barra por tipos y su leyenda (2026-12-29). */
import { html, crudo } from './html.js';
import { tamano } from '../../domain/entities/Espacio.js';

/** `total` es lo que mide la barra entera; `valores`, los bytes de cada parte. */
export function barraEspacio(partes, valores, total) {
    const trozos = partes.filter(p => valores[p.clave] > 0)
        .map(p => html`<i class="barra__trozo barra__trozo--${p.clave}" style="width:${total ? Math.min(100, valores[p.clave] / total * 100).toFixed(2) : 0}%"></i>`).join('');
    const leyenda = partes.map(p => html`<span class="leyenda__item"><i class="barra__trozo--${p.clave}"></i>${p.texto} <b>${tamano(valores[p.clave])}</b></span>`).join('');
    return html`<div class="barra" aria-hidden="true">${crudo(trozos)}</div><div class="leyenda">${crudo(leyenda)}</div>`;
}
