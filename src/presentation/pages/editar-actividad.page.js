/**
 * editar-actividad.page.js — Anotar o editar una actividad de "Mi agenda" (2026-12-11).
 *
 * Al guardar se revisa si a esa hora ya tiene algo (otra actividad o un evento
 * del jardín). Si choca, avisa y el botón pasa a "Guardar de todos modos": el
 * director decide. Al editar, además, "Eliminar" con la confirmación en la
 * propia pantalla.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { NuevaActividad, choquesDeHorario, textoChoque, MAX_TITULO_ACTIVIDAD,
         TEXTO_CONFIRMAR_ELIMINAR_ACTIVIDAD } from '../../domain/entities/MiAgenda.js';
import { html, crudo }         from '../components/html.js';
import { topBar, campoTexto, campoArea, spinner, bloqueError, botonPrimario } from '../components/ui.js';
import { avisoError, avisoExito } from '../components/avisos.js';

let actividad = null;      // la que se edita, o null si es nueva
let categorias = null;
let hoy = null;
let fechaInicial = null;

export function render() {
    actividad    = EstadoRuta.actividad ?? null;
    categorias   = EstadoRuta.categorias ?? null;
    hoy          = EstadoRuta.hoy ?? null;
    fechaInicial = EstadoRuta.fecha ?? null;
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: actividad ? 'Editar actividad' : 'Nueva actividad', volverA: 'mi-agenda' }))}
            <div class="page-content" id="form-actividad">${crudo(spinner('Preparando…'))}</div>
        </div>`;
}

const opcion = (valor, texto, elegido) =>
    html`<option value="${valor}"${crudo(String(valor) === String(elegido) ? ' selected' : '')}>${texto}</option>`;

const textoBoton = () => actividad ? 'Guardar cambios' : 'Agregar a mi agenda';

function pintarFormulario(cont) {
    const a = actividad;
    const todoElDia = a ? !a.horaInicio : false;
    cont.innerHTML = html`
        ${crudo(campoTexto({ id: 'ac-titulo', etiqueta: 'Qué', requerido: true, valor: a?.titulo ?? '',
                             placeholder: 'Ej.: Reunión de profesores' }))}
        <div class="field">
            <label class="field__label" for="ac-categoria">Categoría *</label>
            <select class="field__input field__select" id="ac-categoria">
                ${crudo(categorias.map(c => opcion(c.clave, c.nombre, a?.categoria ?? 'reunion')).join(''))}
            </select>
        </div>
        ${crudo(campoTexto({ id: 'ac-fecha', etiqueta: 'Fecha', tipo: 'date', requerido: true, valor: a?.fecha ?? fechaInicial ?? hoy ?? '' }))}
        <label class="choice"><input type="checkbox" id="ac-todo-dia" ${crudo(todoElDia ? 'checked' : '')} /><span>Todo el día</span></label>
        <div id="bloque-horas" class="evento-horas" ${crudo(todoElDia ? 'hidden' : '')}>
            ${crudo(campoTexto({ id: 'ac-hora-inicio', etiqueta: 'Desde', tipo: 'time', valor: a?.horaInicio ?? '' }))}
            ${crudo(campoTexto({ id: 'ac-hora-fin', etiqueta: 'Hasta (opcional)', tipo: 'time', valor: a?.horaFin ?? '' }))}
        </div>
        ${crudo(campoTexto({ id: 'ac-lugar', etiqueta: 'Lugar', valor: a?.lugar ?? '', placeholder: 'Ej.: Sala de juntas' }))}
        ${crudo(campoArea({ id: 'ac-nota', etiqueta: 'Nota', filas: 4, valor: a?.nota ?? '',
                            placeholder: 'Lo que quiera recordar.' }))}
        <p class="agenda-ayuda"><span class="material-icons">notifications</span>
            Le llegará un recordatorio el día anterior. Sólo usted ve su agenda.</p>
        <div class="alert alert--aviso" id="ac-choque" role="alert" hidden></div>
        ${crudo(botonPrimario({ id: 'btn-guardar-actividad', texto: textoBoton(), icono: 'event' }))}
        ${crudo(actividad ? html`
            <div id="acciones-actividad">
                <div data-paso="inicio" class="acciones-fila">
                    <button class="btn btn--danger btn--block" id="btn-eliminar">
                        <span class="material-icons">delete</span><span class="btn__label">Eliminar</span>
                    </button>
                </div>
                <div class="lightbox__confirmar" data-paso="confirmar" hidden>
                    <p class="lightbox__aviso">¿Eliminar esta actividad? ${TEXTO_CONFIRMAR_ELIMINAR_ACTIVIDAD}</p>
                    <div class="acciones-fila">
                        <button class="btn btn--outlined btn--block" id="btn-no">No</button>
                        <button class="btn btn--danger btn--block" id="btn-si"><span class="btn__label">Sí, eliminar</span></button>
                    </div>
                </div>
            </div>` : '')}`;

    document.getElementById('ac-titulo').maxLength = MAX_TITULO_ACTIVIDAD;
    const todo = document.getElementById('ac-todo-dia');
    todo.addEventListener('change', () => { document.getElementById('bloque-horas').hidden = todo.checked; });
}

export async function init() {
    const cont = document.getElementById('form-actividad');
    try {
        // Si se recargó la página no hay categorías en memoria: se piden.
        if (!categorias || !hoy) {
            const ag = await Casos.administrarMiAgenda.listar();
            categorias = ag.categorias;
            hoy = ag.hoy;
        }
    } catch (e) {
        cont.innerHTML = bloqueError(e.message);
        return;
    }
    pintarFormulario(cont);

    const btn = document.getElementById('btn-guardar-actividad');
    const choque = document.getElementById('ac-choque');
    const etiqueta = (t) => { btn.querySelector('.btn__label').textContent = t; };
    let confirmado = false;     // ya vio el aviso de choque y quiere guardar igual

    // Cambiar el día o la hora obliga a revisar otra vez.
    for (const id of ['ac-fecha', 'ac-hora-inicio', 'ac-hora-fin', 'ac-todo-dia']) {
        document.getElementById(id).addEventListener('change', () => {
            confirmado = false;
            choque.hidden = true;
            etiqueta(textoBoton());
        });
    }

    btn.addEventListener('click', async () => {
        const v = (id) => document.getElementById(id).value;
        const todoElDia = document.getElementById('ac-todo-dia').checked;
        const nueva = new NuevaActividad({
            actividadId: actividad?.id ?? null, categoria: v('ac-categoria'), titulo: v('ac-titulo'),
            lugar: v('ac-lugar'), nota: v('ac-nota'), fecha: v('ac-fecha'),
            horaInicio: todoElDia ? '' : v('ac-hora-inicio'), horaFin: todoElDia ? '' : v('ac-hora-fin'),
        });
        btn.disabled = true;
        etiqueta('Guardando…');
        try {
            if (!confirmado && nueva.horaInicio) {
                // Lo que ya tiene ese día, recién pedido: puede haber cambiado.
                const delDia = await Casos.administrarMiAgenda.listar({ desde: nueva.fecha, hasta: nueva.fecha });
                const titulos = choquesDeHorario(nueva, delDia.actividades, delDia.eventos);
                if (titulos.length) {
                    choque.textContent = textoChoque(titulos);
                    choque.hidden = false;
                    confirmado = true;
                    btn.disabled = false;
                    etiqueta('Guardar de todos modos');
                    return;
                }
            }
            await Casos.administrarMiAgenda.guardar(nueva, { hoy });
            avisoExito(actividad ? 'Actividad actualizada.' : 'Actividad agregada.');
            navegar('mi-agenda', { irA: nueva.fecha });
        } catch (e) {
            avisoError(e.message);
            btn.disabled = false;
            etiqueta(confirmado ? 'Guardar de todos modos' : textoBoton());
        }
    });

    if (!actividad) return;
    const inicio = document.querySelector('#acciones-actividad [data-paso="inicio"]');
    const confirmar = document.querySelector('#acciones-actividad [data-paso="confirmar"]');
    const si = document.getElementById('btn-si');
    document.getElementById('btn-eliminar').addEventListener('click', () => { inicio.hidden = true; confirmar.hidden = false; });
    document.getElementById('btn-no').addEventListener('click', () => { confirmar.hidden = true; inicio.hidden = false; });
    si.addEventListener('click', async () => {
        si.disabled = true;
        si.querySelector('.btn__label').textContent = 'Eliminando…';
        try {
            avisoExito(await Casos.administrarMiAgenda.eliminar(actividad.id));
            navegar('mi-agenda', { irA: actividad.fecha });
        } catch (e) {
            avisoError(e.message);
            si.disabled = false;
            si.querySelector('.btn__label').textContent = 'Sí, eliminar';
        }
    });
}
