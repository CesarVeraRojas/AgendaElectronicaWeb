/**
 * avisoGeneral.js — La franja de un aviso de soporte en el menú (2026-12-29).
 * Qué dice lo decide domain/entities/AvisoGeneral.js.
 */
import { html, crudo } from './html.js';

export function franjaAviso(v, { id = '', boton = v.sePuedeCerrar } = {}) {
    return html`
        <div class="aviso-general aviso-general--${v.tono}" data-aviso="${id}">
            <span class="material-icons" aria-hidden="true">${v.icono}</span>
            <div><strong>${v.titulo}</strong><p>${v.texto}</p>
            ${crudo(boton ? '<button type="button" class="btn btn--text" data-entendido>Entendido</button>' : '')}</div>
        </div>`;
}
