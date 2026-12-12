/**
 * dialogo.js — Ventana de diálogo sobre la pantalla (2026-12-11).
 *
 * Espejo del AlertDialog de Android. Se cierra con un botón, con Escape o
 * tocando fuera (equivale a cancelar: devuelve null).
 *
 *   const r = await abrirDialogo({
 *       titulo: '¿Quitar…?', parrafos: ['…'], cuerpo: '<html confiable>',
 *       botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Sí, quitar', valor: 'si', clase: 'btn--peligro' }],
 *       leer: (el) => … // lo que haya que leer del diálogo antes de cerrarlo
 *   });
 *   // r = { valor, datos } — datos es lo que devolvió leer(el) (o undefined)
 */
import { html, crudo } from './html.js';

export function abrirDialogo({ titulo, parrafos = [], cuerpo = '', botones = [], leer = null }) {
    return new Promise((resolver) => {
        const velo = document.createElement('div');
        velo.className = 'velo';
        velo.innerHTML = html`
            <div class="dialogo" role="dialog" aria-modal="true" aria-labelledby="dialogo-titulo">
                <h2 id="dialogo-titulo">${titulo}</h2>
                ${crudo(parrafos.map(p => html`<p>${p}</p>`).join(''))}
                ${crudo(cuerpo)}
                <div class="dialogo__botones">
                    ${crudo(botones.map((b, i) => html`
                        <button class="btn ${b.clase ?? (b.valor === null ? 'btn--outlined' : 'btn--primary')}" data-boton="${i}">${b.texto}</button>`).join(''))}
                </div>
            </div>`;
        const cerrar = (valor) => {
            const datos = valor !== null && leer ? leer(velo) : undefined;
            document.removeEventListener('keydown', alTeclear);
            velo.remove();
            resolver({ valor, datos });
        };
        const alTeclear = (e) => { if (e.key === 'Escape') cerrar(null); };
        velo.addEventListener('click', (e) => {
            if (e.target === velo) { cerrar(null); return; }
            const b = e.target.closest('[data-boton]');
            if (b) cerrar(botones[Number(b.dataset.boton)].valor ?? null);
        });
        document.addEventListener('keydown', alTeclear);
        document.body.appendChild(velo);
        velo.querySelector('[data-boton]:last-of-type')?.focus();
    });
}

/** ¿Sí o no? Devuelve true si se aceptó. */
export async function confirmar({ titulo, parrafos = [], aceptar = 'Aceptar', cancelar = 'Cancelar', peligro = false }) {
    const { valor } = await abrirDialogo({
        titulo, parrafos,
        botones: [{ texto: cancelar, valor: null }, { texto: aceptar, valor: 'si', clase: peligro ? 'btn--peligro' : 'btn--primary' }],
    });
    return valor === 'si';
}

/** Sólo informa, con un botón. */
export async function informar({ titulo, parrafos = [], boton = 'Entendido' }) {
    await abrirDialogo({ titulo, parrafos, botones: [{ texto: boton, valor: 'ok', clase: 'btn--primary' }] });
}
