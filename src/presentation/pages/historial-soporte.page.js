/**
 * historial-soporte.page.js — Qué hizo soporte, cuándo y a quién (2026-12-28).
 * Sólo web y sólo rol soporte. No se puede editar ni borrar.
 */
import { Casos }       from '../../core/container.js';
import { PERIODOS, GRUPOS_ACCIONES, queHizo, aQuien, horaDe, tituloDelDia, porDias } from '../../domain/entities/HistorialSoporte.js';
import { html, crudo } from '../components/html.js';
import { topBar, seccion, spinner, estadoVacio, bloqueError, campoSelect, botonSecundario } from '../components/ui.js';
import { avisoError }  from '../components/avisos.js';

let anotaciones = [];
let hoy = null;
let vuelta = 0;   // para no pintar la respuesta de un filtro que ya se cambió

export function render() {
    anotaciones = [];
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Historial', volverA: 'menu' }))}
            <div class="page-content">
                <div class="filtros-historial" id="filtros">
                    ${crudo(campoSelect({ id: 'f-jardin', etiqueta: 'Jardín', placeholder: 'Todos los jardines' }))}
                    ${crudo(campoSelect({ id: 'f-dias', etiqueta: 'Período', placeholder: '', opciones: PERIODOS, valor: '30' }))}
                    ${crudo(campoSelect({ id: 'f-grupo', etiqueta: 'Qué se hizo', placeholder: '', opciones: GRUPOS_ACCIONES }))}
                </div>
                <div id="historial" class="historial"></div>
                <p class="field__ayuda historial__pie">Nunca se guardan contraseñas aquí. El historial no se puede editar ni borrar desde la web.</p>
            </div>
        </div>`;
}

const fila = (a) => html`
    <div class="anotacion">
        <span class="anotacion__icono"><span class="material-icons">${queHizo(a).icono}</span></span>
        <div class="anotacion__texto">
            <strong>${queHizo(a).texto}</strong>
            <span>${aQuien(a)}</span>
            ${crudo(a.detalle ? html`<span>${a.detalle}</span>` : '')}
            <small>${horaDe(a.cuando)} · ${a.soporte}</small>
        </div>
    </div>`;

function pintar(hayMas) {
    document.getElementById('historial').innerHTML = anotaciones.length
        ? porDias(anotaciones).map(d => seccion(tituloDelDia(d.dia, hoy), d.anotaciones.map(fila).join(''))).join('')
          + (hayMas ? botonSecundario({ id: 'btn-mas', texto: 'Ver más antiguos', icono: 'expand_more', ancho: true }) : '')
        : estadoVacio('No hay nada anotado con esos filtros.', 'history');
}

async function cargar(seguir = false) {
    const mia = ++vuelta;
    const zona = document.getElementById('historial');
    const valor = (id) => document.getElementById(id).value;
    if (!seguir) { anotaciones = []; zona.innerHTML = spinner(); }
    try {
        const r = await Casos.atenderCuentas.historial({
            colegioId: Number(valor('f-jardin')) || null, dias: Number(valor('f-dias')), grupo: valor('f-grupo'),
            antes: seguir ? anotaciones.at(-1)?.id : null,
        });
        if (mia !== vuelta || !zona.isConnected) return;
        hoy = r.hoy;
        anotaciones = anotaciones.concat(r.anotaciones);
        pintar(r.hayMas);
    } catch (e) {
        if (mia !== vuelta || !zona.isConnected) return;
        if (!seguir) { zona.innerHTML = bloqueError(e.message); return; }
        avisoError(e.message);
        document.getElementById('btn-mas').disabled = false;
    }
}

export async function init() {
    document.getElementById('filtros').addEventListener('change', () => cargar());
    document.getElementById('historial').addEventListener('click', (ev) => {
        const mas = ev.target.closest('#btn-mas');
        if (mas) { mas.disabled = true; cargar(true); }
    });
    cargar();
    try {
        const { jardines } = await Casos.administrarJardines.listar();
        const select = document.getElementById('f-jardin');
        select?.insertAdjacentHTML('beforeend', jardines.map(j => html`<option value="${j.id}">${j.nombre}</option>`).join(''));
    } catch {
        // Sin la lista de jardines, el historial se puede ver igual.
    }
}
