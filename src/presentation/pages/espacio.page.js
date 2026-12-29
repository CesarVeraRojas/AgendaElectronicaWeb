/**
 * espacio.page.js — Cuánto ocupa cada jardín en el hosting (2026-12-29). Sólo
 * web y sólo rol soporte. Sólo informa: no borra nada.
 */
import { Casos }       from '../../core/container.js';
import { PARTES, PARTES_JARDIN, tamano, porcentaje, textoCrecimiento, textoMedido, textoCrecioJardin } from '../../domain/entities/Espacio.js';
import { html, crudo } from '../components/html.js';
import { topBar, seccion, spinner, bloqueError, botonSecundario } from '../components/ui.js';
import { franja }       from '../components/estadoJardin.js';
import { barraEspacio } from '../components/barraEspacio.js';
import { avisoError, avisoExito } from '../components/avisos.js';

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Espacio', volverA: 'menu' }))}
            <div class="page-content" id="espacio">${crudo(spinner('Midiendo los archivos…'))}</div>
        </div>`;
}

function pintar(e) {
    const mayor = Math.max(1, ...e.jardines.map(j => j.total));
    const jardin = (j) => html`
        <div class="espacio-jardin">
            <div class="espacio-jardin__cabeza"><strong>${j.nombre}</strong><b>${tamano(j.total)}</b></div>
            ${crudo(barraEspacio(PARTES_JARDIN, j, mayor))}
            <p class="jardin__pie">${textoCrecioJardin(j)}</p>
        </div>`;
    document.getElementById('espacio').innerHTML = html`
        ${crudo(seccion('Todo el hosting', html`
            <div class="espacio-total"><b>${tamano(e.total)}</b><span>de ${tamano(e.plan)} · ${porcentaje(e.total, e.plan)} ocupado</span></div>
            ${crudo(barraEspacio(PARTES, e.partes, e.plan))}
            ${crudo(franja(textoCrecimiento(e)))}
            ${crudo(e.completa ? '' : '<p class="field__ayuda">No se pudo revisar toda la cuenta del hosting: el total real puede ser mayor. Lo de los jardines sí está completo.</p>')}
            <div class="espacio-pie"><span>${textoMedido(e)}</span>
                ${crudo(botonSecundario({ id: 'btn-medir', texto: 'Medir de nuevo', icono: 'refresh' }))}</div>`))}
        ${crudo(seccion('Por jardín', e.jardines.map(jardin).join('') + (e.sinDueno ? html`
            <div class="espacio-jardin">
                <div class="espacio-jardin__cabeza"><strong>Archivos de niños retirados</strong><b>${tamano(e.sinDueno)}</b></div>
                <p class="jardin__pie">Fotos y archivos que quedaron en el servidor y nadie ve en la app. Aquí sólo se informa: no se borra nada.</p>
            </div>` : '')))}
        <p class="field__ayuda historial__pie">Sólo cantidades: aquí no se ven fotos ni nombres de niños. La cifra exacta del plan está en cPanel.</p>`;
    document.getElementById('btn-medir').addEventListener('click', medir);
}

async function medir(ev) {
    const btn = ev.currentTarget;
    btn.disabled = true;
    btn.querySelector('.btn__label').textContent = 'Midiendo…';
    try {
        const e = await Casos.consultarEspacio.medir();
        if (!btn.isConnected) return;
        pintar(e);
        avisoExito('Espacio medido.');
    } catch (e) {
        if (!btn.isConnected) return;
        avisoError(e.message);
        btn.disabled = false;
        btn.querySelector('.btn__label').textContent = 'Medir de nuevo';
    }
}

export async function init() {
    const caja = document.getElementById('espacio');
    // Sin esperar aquí: medir puede tardar, y el router enlaza la flecha al terminar init().
    Casos.consultarEspacio.ver()
        .then(e => { if (caja.isConnected) pintar(e); })
        .catch(e => { if (caja.isConnected) caja.innerHTML = bloqueError(e.message); });
}
