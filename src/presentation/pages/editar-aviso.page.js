/**
 * editar-aviso.page.js — Escribir, corregir o repetir un aviso a los jardines
 * (2026-12-29). Antes de publicarlo se ve cómo queda y a cuántos les llega.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { TIPOS_AVISO, MAX_TITULO_AVISO, MAX_MENSAJE_AVISO, AvisoGeneral, textoSugerido, comoSeVe, textoAlcance, seQuitaSolo } from '../../domain/entities/AvisoGeneral.js';
import { html, crudo }         from '../components/html.js';
import { topBar, seccion, campoTexto, campoArea, campoSelect, botonPrimario } from '../components/ui.js';
import { franjaAviso }         from '../components/avisoGeneral.js';
import { abrirDialogo }        from '../components/dialogo.js';
import { avisoError, avisoExito } from '../components/avisos.js';

let aviso = null;
let tipo = 'mantenimiento';
let sugerido = null;     // lo último que se escribió solo: lo que cambie la persona no se pisa

const paraCampo = (t) => String(t ?? '').replace(' ', 'T').slice(0, 16);
const el = (id) => document.getElementById(id);
const casilla = (id, texto, si) => html`<label class="casilla"><input type="checkbox" id="${id}" ${crudo(si ? 'checked' : '')}> ${texto}</label>`;

export function render() {
    aviso = EstadoRuta.aviso ?? new AvisoGeneral({});
    tipo = aviso.tipo;
    const editando = Boolean(aviso.id);
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: editando ? 'Editar aviso' : 'Nuevo aviso', volverA: 'avisos-soporte' }))}
            <div class="page-content">
                ${crudo(seccion('Qué pasa', html`
                    <div class="filtros" id="tipos">${crudo(TIPOS_AVISO.map(t => html`<button type="button" class="filtro" data-tipo="${t.clave}">${t.texto}</button>`).join(''))}</div>
                    <div class="dos-campos">
                        <div id="caja-empieza">${crudo(campoTexto({ id: 'empieza', etiqueta: 'Empieza', tipo: 'datetime-local', requerido: true, valor: paraCampo(aviso.empieza) }))}</div>
                        ${crudo(campoTexto({ id: 'termina', etiqueta: 'Termina', tipo: 'datetime-local', requerido: true, valor: paraCampo(aviso.termina) }))}
                    </div>
                    ${crudo(campoTexto({ id: 'titulo', etiqueta: 'Título', requerido: true, valor: aviso.titulo }))}
                    ${crudo(campoArea({ id: 'mensaje', etiqueta: 'Mensaje', requerido: true, filas: 4, valor: aviso.mensaje }))}
                    <p class="field__ayuda" id="ayuda"></p>`))}
                ${crudo(seccion('Quién lo ve', html`
                    ${crudo(campoSelect({ id: 'jardin', etiqueta: 'Jardín', placeholder: 'Todos los jardines',
                        opciones: aviso.colegioId === null ? [] : [{ valor: aviso.colegioId, etiqueta: aviso.jardin ?? 'Un jardín' }], valor: aviso.colegioId ?? '' }))}
                    <div class="casillas">${crudo(casilla('direccion', 'Dirección', aviso.direccion) + casilla('profesionales', 'Profesionales', aviso.profesionales) + casilla('familias', 'Familias', aviso.familias))}</div>
                    ${crudo(casilla('celular', editando ? 'Avisar otra vez al celular' : 'Enviarlo también como aviso al celular', !editando && aviso.alCelular))}`))}
                ${crudo(botonPrimario({ id: 'btn-ver', texto: 'Ver cómo queda y publicar', icono: 'visibility' }))}
            </div>
        </div>`;
}

/** Escribe el título y el mensaje, salvo lo que la persona ya cambió. */
function sugerir() {
    const nuevo = textoSugerido(tipo, el('empieza').value, el('termina').value);
    for (const campo of ['titulo', 'mensaje']) {
        if (el(campo).value === '' || el(campo).value === sugerido[campo]) el(campo).value = nuevo[campo];
    }
    sugerido = nuevo;
}

function pintarTipo() {
    const mantenimiento = tipo === 'mantenimiento';
    document.querySelectorAll('[data-tipo]').forEach(b => {
        b.classList.toggle('filtro--activo', b.dataset.tipo === tipo);
        b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo));
    });
    el('caja-empieza').hidden = !mantenimiento;
    document.querySelector('label[for=termina]').textContent = mantenimiento ? 'Termina *' : 'Se muestra hasta *';
    el('ayuda').textContent = {
        mantenimiento: 'El texto se escribe solo con las fechas; puede cambiarlo. Se anuncia desde que lo publica; en esas horas dirá "Estamos en mantenimiento".',
        problema: 'Se muestra desde que lo publica. Puede cambiar el texto. Quítelo cuando se resuelva.',
        novedad: 'Se muestra desde que lo publica.',
    }[tipo];
}

const leer = () => new AvisoGeneral({
    id: aviso.id, tipo, titulo: el('titulo').value, mensaje: el('mensaje').value,
    empieza: tipo === 'mantenimiento' ? el('empieza').value : '', termina: el('termina').value,
    colegioId: el('jardin').value ? Number(el('jardin').value) : null,
    direccion: el('direccion').checked, profesionales: el('profesionales').checked, familias: el('familias').checked, alCelular: el('celular').checked,
});

async function verYPublicar() {
    const btn = el('btn-ver');
    const a = leer();
    btn.disabled = true;
    try {
        // La hora de "ya pasó" la mira el servidor: el reloj de este equipo puede estar mal.
        const al = await Casos.administrarAvisos.preparar(a, null);
        const quienes = textoAlcance(al);
        if (!quienes) { avisoError('Con esa selección no le llega a nadie.'); return; }
        const { valor } = await abrirDialogo({
            titulo: a.id ? '¿Guardar los cambios?' : '¿Publicar este aviso?',
            cuerpo: html`<p>Así lo verán en el menú:</p>
                ${crudo(franjaAviso(comoSeVe(a, ''), { boton: false }))}
                <p>Lo verán <b>${quienes}</b> de ${al.jardines === 1 ? 'un jardín' : `${al.jardines} jardines`}. Se muestra desde ahora y ${seQuitaSolo(a.termina)}
                ${a.alCelular ? 'También llegará como aviso al celular.' : a.id ? 'No se avisará otra vez al celular.' : 'No llegará como aviso al celular.'}</p>`,
            botones: [{ texto: 'Seguir editando', valor: null }, { texto: a.id ? 'Guardar' : 'Publicar', valor: 'si' }],
        });
        if (valor !== 'si') return;
        const r = await Casos.administrarAvisos.publicar(a);
        avisoExito(r.mensaje);
        navegar('avisos-soporte');
    } catch (e) {
        avisoError(e.message);
    } finally {
        btn.disabled = false;
    }
}

export async function init() {
    el('titulo').maxLength = MAX_TITULO_AVISO;
    el('mensaje').maxLength = MAX_MENSAJE_AVISO;
    sugerido = textoSugerido(tipo, aviso.empieza, aviso.termina);
    pintarTipo();
    sugerir();
    el('tipos').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-tipo]');
        if (!b) return;
        tipo = b.dataset.tipo;
        pintarTipo();
        sugerir();
    });
    el('empieza').addEventListener('change', sugerir);
    el('termina').addEventListener('change', sugerir);
    el('btn-ver').addEventListener('click', verYPublicar);
    Casos.administrarJardines.listar().then(({ jardines }) => {
        el('jardin')?.insertAdjacentHTML('beforeend', jardines.filter(j => j.id !== aviso.colegioId)
            .map(j => html`<option value="${j.id}">${j.nombre}</option>`).join(''));
    }).catch(() => avisoError('No se pudo cargar la lista de jardines.'));
}
