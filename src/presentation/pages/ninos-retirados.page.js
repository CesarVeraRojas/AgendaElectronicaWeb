/**
 * ninos-retirados.page.js — Los niños retirados del jardín (2026-12-29).
 *
 * Cuelga del Directorio. Cada uno con el grupo en que estaba y la fecha; al
 * tocarlo se abre su ficha (ficha-retirado), donde se puede reintegrar.
 */
import { Casos }   from '../../core/container.js';
import { navegar } from '../router/index.js';
import { filtrarNinos, TEXTO_SIN_COINCIDENCIAS } from '../../domain/entities/Directorio.js';
import { textoEstabaEn, textoRetiradoEl, textoResumenRetirados, TEXTO_SIN_RETIRADOS,
         TEXTO_RETIRADOS } from '../../domain/entities/Retiro.js';
import { avatarNino } from '../components/avatarNino.js';
import { html, crudo } from '../components/html.js';
import { topBar, spinner, estadoVacio, bloqueError } from '../components/ui.js';

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Niños retirados', volverA: 'directorio' }))}
            <div class="page-content">
                <div class="franja franja--gris"><span class="material-icons">info</span><span>${TEXTO_RETIRADOS}</span></div>
                <div class="dir-buscar" id="ret-bloque-buscar" hidden>
                    <span class="material-icons">search</span>
                    <input class="field__input" id="ret-buscar" type="search" placeholder="Buscar por nombre…"
                           aria-label="Buscar por nombre" autocomplete="off" />
                </div>
                <div id="ret-lista">${crudo(spinner('Cargando…'))}</div>
            </div>
        </div>`;
}

export async function init() {
    const cont = document.getElementById('ret-lista');
    const buscar = document.getElementById('ret-buscar');
    let ninos;
    try {
        ninos = await Casos.retirarNino.listar();
    } catch (e) {
        cont.innerHTML = bloqueError(e.message);
        return;
    }
    if (!ninos.length) { cont.innerHTML = estadoVacio(TEXTO_SIN_RETIRADOS, 'person_off'); return; }
    document.getElementById('ret-bloque-buscar').hidden = false;

    const pintar = () => {
        const visibles = filtrarNinos(ninos, buscar.value);
        cont.innerHTML = html`<p class="dir-resumen">${textoResumenRetirados(ninos.length, visibles.length)}</p>`
            + (visibles.length ? visibles.map(n => html`
                <button class="nino" data-id="${n.id}">
                    ${crudo(avatarNino(n))}
                    <span class="nino__datos">
                        <span class="nino__nombre">${n.nombres} ${n.apellidos}</span>
                        ${crudo(textoEstabaEn(n) ? html`<span class="nino__sub">${textoEstabaEn(n)}</span>` : '')}
                        <span class="nino__sub">${textoRetiradoEl(n)}</span>
                    </span>
                    <span class="material-icons nino__flecha">chevron_right</span>
                </button>`).join('') : estadoVacio(TEXTO_SIN_COINCIDENCIAS, 'search_off'));
    };
    buscar.addEventListener('input', pintar);
    cont.addEventListener('click', (ev) => {
        const b = ev.target.closest('.nino[data-id]');
        if (b) navegar('ficha-retirado', { estudianteId: Number(b.dataset.id) });
    });
    pintar();
}
