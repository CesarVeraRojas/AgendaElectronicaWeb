/**
 * elegir-foto-perfil.page.js — Elegir la foto de perfil entre las fotos del
 * niño en la galería (2026-12-11).
 *
 * Se llega desde la ficha del niño ("Elegir de sus fotos"). Se toca una foto,
 * "Usar esta foto", se confirma viendo cómo queda en círculo, y vuelve a la
 * ficha. El servidor COPIA la foto: la de la galería sigue igual.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { tituloElegir, tituloConfirmar, TEXTO_CONFIRMAR_GALERIA } from '../../domain/entities/FotoPerfil.js';
import { html, crudo }         from '../components/html.js';
import { topBar, spinner, estadoVacio, bloqueError } from '../components/ui.js';
import { abrirDialogo }        from '../components/dialogo.js';
import { avisoExito, avisoError } from '../components/avisos.js';

let nino = null;
let fotos = [];
let siguiente = null;
let hayMas = false;
let elegida = null;

export function render() {
    if (EstadoRuta.estudiante) nino = EstadoRuta.estudiante;
    fotos = []; siguiente = null; hayMas = false; elegida = null;
    if (!nino) {
        return html`<div class="page">${crudo(topBar({ titulo: 'Elegir foto', volverA: 'ficha-estudiante' }))}
            <div class="page-content">${crudo(bloqueError('No se indicó el niño. Vuelva a su ficha.'))}</div></div>`;
    }
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: tituloElegir(nino), volverA: 'ficha-estudiante' }))}
            <div class="page-content page-content--con-barra">
                <p class="dir-resumen">Toque la foto que quiere usar como foto de perfil.</p>
                <div id="efp-fotos">${crudo(spinner('Cargando sus fotos…'))}</div>
            </div>
            <div class="barra-fija">
                <button class="btn btn--primary btn--block" id="efp-usar" disabled>
                    <span class="material-icons">check</span><span class="btn__label">Usar esta foto</span>
                </button>
            </div>
        </div>`;
}

function pintar() {
    const cont = document.getElementById('efp-fotos');
    if (!fotos.length) { cont.innerHTML = estadoVacio(`${nino.nombres} todavía no tiene fotos en la galería.`, 'photo_library'); return; }
    cont.innerHTML = html`<div class="galeria-perfil">${crudo(fotos.map(f => html`
            <button class="galeria-perfil__foto${crudo(String(f.id) === String(elegida?.id) ? ' galeria-perfil__foto--sel' : '')}"
                    data-foto="${f.id}" aria-label="Elegir esta foto">
                <img src="${f.fotoUrl}" alt="" loading="lazy" />
            </button>`).join(''))}</div>`
        + (hayMas ? html`<button class="btn btn--outlined btn--block" id="efp-mas"><span class="btn__label">Ver más fotos</span></button>` : '');
    document.getElementById('efp-usar').disabled = !elegida;
}

async function cargar() {
    const pagina = await Casos.gestionarFotoPerfil.fotosDeGaleria(nino.id, siguiente);
    fotos = fotos.concat(pagina.fotos);
    hayMas = pagina.hayMas;
    siguiente = pagina.siguiente;
}

export async function init() {
    if (!nino) return;
    const cont = document.getElementById('efp-fotos');
    const usar = document.getElementById('efp-usar');
    try { await cargar(); } catch (e) { cont.innerHTML = bloqueError(e.message); return; }
    pintar();

    cont.addEventListener('click', async (e) => {
        if (e.target.closest('#efp-mas')) {
            try { await cargar(); pintar(); } catch (err) { avisoError(err.message); }
            return;
        }
        const b = e.target.closest('[data-foto]');
        if (!b) return;
        elegida = fotos.find(f => String(f.id) === b.dataset.foto) ?? null;
        pintar();
    });

    usar.addEventListener('click', async () => {
        if (!elegida) return;
        const { valor } = await abrirDialogo({
            titulo: tituloConfirmar(nino),
            cuerpo: html`<div class="previa-foto"><img src="${elegida.fotoUrl}" alt="" /></div><p>${TEXTO_CONFIRMAR_GALERIA}</p>`,
            botones: [{ texto: 'Elegir otra', valor: null }, { texto: 'Sí, usar', valor: 'si' }],
        });
        if (valor !== 'si') return;
        usar.disabled = true;
        try {
            await Casos.gestionarFotoPerfil.usarDeGaleria(nino.id, elegida.id);
            avisoExito(`Foto de ${nino.nombres} guardada.`);
            navegar('ficha-estudiante');
        } catch (err) {
            avisoError(err.message);
            usar.disabled = false;
        }
    });
}
