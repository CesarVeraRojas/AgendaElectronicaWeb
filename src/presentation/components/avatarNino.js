/**
 * avatarNino.js — La foto de perfil del niño o, si no tiene, sus iniciales en
 * un círculo de color (2026-12-11). Lo usan el Directorio, la ficha,
 * Asistencia, Agenda Diaria y Agregar niños a un grupo.
 *
 * Si la foto no carga (borrada, sin conexión), se cambia sola por las
 * iniciales: nunca queda un ícono de imagen rota.
 */
import { html, crudo } from './html.js';
import { iniciales, colorDeNino } from '../../domain/entities/Directorio.js';

const circuloIniciales = (n, clase) =>
    html`<span class="nino__avatar ${crudo(clase)}" style="background:${colorDeNino(n.id)}">${iniciales(n)}</span>`;

/** `clase`: clases extra (texto fijo del código, no datos), p. ej. 'nino__avatar--grande'. */
export function avatarNino(n, clase = '') {
    if (!n?.fotoPerfil) return circuloIniciales(n ?? {}, clase);
    return html`<img class="nino__avatar nino__avatar--foto ${crudo(clase)}" src="${n.fotoPerfil}" alt=""
                     loading="lazy" data-ninoid="${n.id}" data-iniciales="${iniciales(n)}" data-clase="${clase}" />`;
}

// Una sola vez: si una foto de perfil falla, va el círculo con las iniciales.
if (typeof document !== 'undefined' && !globalThis.__avatarNinoListo) {
    globalThis.__avatarNinoListo = true;
    document.addEventListener('error', (e) => {
        const img = e.target;
        if (!(img instanceof HTMLImageElement) || !img.classList.contains('nino__avatar--foto')) return;
        const span = document.createElement('span');
        span.className = `nino__avatar ${img.dataset.clase ?? ''}`.trim();
        span.style.background = colorDeNino(img.dataset.ninoid);
        span.textContent = img.dataset.iniciales ?? '?';
        img.replaceWith(span);
    }, true);
}
