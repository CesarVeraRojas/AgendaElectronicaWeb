/**
 * estadoJardin.js — La pastilla y la franja de aviso del estado de un jardín
 * (2026-12-15). Qué dicen lo decide domain/entities/EstadoJardin.js.
 */
import { html, crudo } from './html.js';

export function pastilla(s) {
    return html`<span class="pastilla pastilla--${s.clave}">${s.etiqueta}</span>`;
}

export function franja(aviso) {
    if (!aviso) return '';
    return html`
        <div class="franja franja--${aviso.tono}">
            <span class="material-icons">${aviso.icono}</span>
            <span>${crudo(aviso.fuerte ? html`<b>${aviso.fuerte}</b>` : '')}${aviso.texto}</span>
        </div>`;
}
