/**
 * avisos-soporte.page.js — Los avisos que soporte publicó (2026-12-29): los que
 * se están mostrando y los últimos que ya no. Sólo web y sólo rol soporte.
 */
import { Casos }       from '../../core/container.js';
import { navegar }     from '../router/index.js';
import { estadoDeAviso, paraQuien, repetirAviso } from '../../domain/entities/AvisoGeneral.js';
import { html, crudo } from '../components/html.js';
import { topBar, spinner, estadoVacio, bloqueError, botonPrimario } from '../components/ui.js';
import { pastilla }    from '../components/estadoJardin.js';
import { confirmar }   from '../components/dialogo.js';
import { avisoError, avisoExito } from '../components/avisos.js';

let avisos = [];

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Avisos', volverA: 'menu' }))}
            <div class="page-content">
                ${crudo(botonPrimario({ id: 'btn-nuevo', texto: 'Nuevo aviso', icono: 'add' }))}
                <div id="avisos" class="historial"></div>
            </div>
        </div>`;
}

const dato = (icono, texto) => html`<p class="jardin__dato"><span class="material-icons">${icono}</span>${texto}</p>`;
const boton = (accion, id, icono, texto, clase = '') => html`
    <button class="btn btn--outlined ${clase}" data-accion="${accion}" data-id="${id}">
        <span class="material-icons">${icono}</span><span class="btn__label">${texto}</span>
    </button>`;

function tarjeta(a) {
    const e = estadoDeAviso(a);
    return html`
        <section class="card card--section">
            <div class="jardin__cabeza"><h2 class="card__title">${a.titulo}</h2>${crudo(pastilla(e))}</div>
            <div class="card__body">
                <p class="aviso-soporte__texto">${a.mensaje}</p>
                ${crudo(dato('schedule', e.cuando))}
                ${crudo(dato('groups', paraQuien(a)))}
                ${crudo(a.alCelular ? dato('notifications', 'También como aviso al celular') : '')}
                <div class="acciones-fila acciones-fila--envuelve">${crudo(a.vigente
                    ? boton('editar', a.id, 'edit', 'Editar') + boton('quitar', a.id, 'visibility_off', 'Quitar ahora', 'cuenta__desactivar')
                    : boton('repetir', a.id, 'content_copy', 'Usar de nuevo'))}</div>
            </div>
        </section>`;
}

async function cargar() {
    const caja = document.getElementById('avisos');
    if (!caja) return;
    caja.innerHTML = spinner();
    try {
        avisos = (await Casos.administrarAvisos.listar()).avisos;
        if (caja.isConnected) caja.innerHTML = avisos.length ? avisos.map(tarjeta).join('') : estadoVacio('Todavía no ha publicado avisos.', 'campaign');
    } catch (e) {
        if (caja.isConnected) caja.innerHTML = bloqueError(e.message);
    }
}

async function quitar(a, btn) {
    const si = await confirmar({
        titulo: '¿Quitar este aviso?',
        parrafos: [`"${a.titulo}" dejará de verse en el menú de todos.`, 'A quien ya le llegó al celular no se le puede borrar.'],
        aceptar: 'Sí, quitar', peligro: true,
    });
    if (!si) return;
    btn.disabled = true;
    try {
        await Casos.administrarAvisos.quitar(a);
        avisoExito('Aviso quitado.');
    } catch (e) { avisoError(e.message); }
    cargar();          // también si falló: puede que ya hubiera terminado
}

export async function init() {
    document.getElementById('btn-nuevo').addEventListener('click', () => navegar('editar-aviso'));
    document.getElementById('avisos').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-accion]');
        const a = b && avisos.find(x => String(x.id) === b.dataset.id);
        if (!a) return;
        if (b.dataset.accion === 'editar') navegar('editar-aviso', { aviso: a });
        else if (b.dataset.accion === 'repetir') navegar('editar-aviso', { aviso: repetirAviso(a) });
        else quitar(a, b);
    });
    cargar();
}
