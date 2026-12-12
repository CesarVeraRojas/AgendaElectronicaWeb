/**
 * asistencia.page.js — Toma de asistencia por grupo y fecha.
 * Cada niño con su foto de perfil, o sus iniciales (2026-12-11).
 * Espejo de: AsistenciaScreen.kt + AsistenciaViewModel.kt
 *
 * Todos los estudiantes arrancan en ASISTIO, igual que en Android, y al
 * guardar se envía uno por uno (el backend expone un endpoint por estudiante).
 *
 * Abrir lo ya registrado (2026-12-12): al elegir grupo o fecha se lee la
 * asistencia de ese día. Si ya hay, cada niño sale como quedó, con una franja
 * verde (cuántos, quién y cuándo) y el botón "Guardar cambios"; el niño sin
 * registro lleva "Sin registrar" y empieza en Asistio. Si no hay, franja gris
 * "Lista nueva" y todos en Asistio, como antes.
 */
import { avatarNino } from '../components/avatarNino.js';
import { Casos }            from '../../core/container.js';
import { ETIQUETAS_ASISTENCIA } from '../../domain/entities/Asistencia.js';
import { html, esc, crudo } from '../components/html.js';
import { topBar, seccion, spinner, estadoVacio, bloqueError, campoSelect, campoTexto, botonPrimario } from '../components/ui.js';
import { hoyIso }           from '../components/formato.js';
import { avisoError, avisoExito } from '../components/avisos.js';
import { confirmar } from '../components/dialogo.js';
import { avisoAsistencia, ETIQUETA_SIN_REGISTRAR, BOTON_GUARDAR_CAMBIOS,
         BOTON_GUARDAR_ASISTENCIA } from '../../domain/entities/RegistroGuardado.js';

/** Estado local de la pantalla: [{estudiante, estado}] */
let listaAsistencia = [];

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Registro de Asistencia', volverA: 'menu' }))}
            <div class="page-content">
                ${crudo(seccion('Seleccionar Fecha y Grupo', `
                    <div class="row-fields">
                        ${campoTexto({ id: 'fecha', etiqueta: 'Fecha', tipo: 'date', valor: hoyIso() })}
                        ${campoSelect({ id: 'grupo', etiqueta: 'Grupo', opciones: [], placeholder: 'Cargando…', deshabilitado: true })}
                    </div>`))}

                <div id="aviso-carga" aria-live="polite"></div>
                <div id="lista-estudiantes">
                    ${crudo(estadoVacio('Seleccione un grupo para ver los estudiantes.', 'groups'))}
                </div>

                ${crudo(botonPrimario({ id: 'btn-guardar', texto: 'Guardar Asistencia', deshabilitado: true }))}
            </div>
        </div>`;
}

let guardada = null;   // {en, por} del último guardado de ese día, o null
let sucio = false;     // ¿cambió algún estado sin guardar?

function pintarAviso(nombreGrupo, sinLeer) {
    const cont = document.getElementById('aviso-carga');
    const btn = document.querySelector('#btn-guardar .btn__label');
    if (!listaAsistencia.length) { cont.innerHTML = ''; btn.textContent = BOTON_GUARDAR_ASISTENCIA; return; }
    const a = sinLeer
        ? { tipo: 'nueva', titulo: 'No se pudo leer la asistencia guardada', texto: 'Todos aparecen en Asistio. Si guarda, reemplaza lo registrado este día.' }
        : avisoAsistencia(listaAsistencia, guardada, hoyIso(), nombreGrupo);
    cont.innerHTML = html`
        <div class="aviso-carga aviso-carga--${crudo(a.tipo)}">
            <span class="material-icons">${a.tipo === 'guardada' ? 'check_circle' : 'edit_note'}</span>
            <div><b>${a.titulo}</b>${a.texto}</div>
        </div>`;
    btn.textContent = a.tipo === 'guardada' ? BOTON_GUARDAR_CAMBIOS : BOTON_GUARDAR_ASISTENCIA;
}

function pintarEstudiantes() {
    const cont = document.getElementById('lista-estudiantes');

    if (!listaAsistencia.length) {
        cont.innerHTML = estadoVacio('Este grupo no tiene estudiantes.', 'group_off');
        document.getElementById('btn-guardar').disabled = true;
        return;
    }

    cont.innerHTML = listaAsistencia.map((item, i) => html`
        <article class="card att-card att-card--foto">
            ${crudo(avatarNino(item.estudiante, 'nino__avatar--lista'))}
            <div class="att-card__cuerpo">
                <p class="att-card__name">${item.estudiante.nombreCompleto}${crudo(item.sinRegistrar ? html`<span class="chip-sin-registrar">${ETIQUETA_SIN_REGISTRAR}</span>` : '')}</p>
                <div class="att-card__states">
                    ${crudo(ETIQUETAS_ASISTENCIA.map(op => `
                        <label class="choice" for="est-${i}-${esc(op.valor)}">
                            <input type="radio" id="est-${i}-${esc(op.valor)}" name="estado-${i}"
                                   value="${esc(op.valor)}" ${item.estado === op.valor ? 'checked' : ''} />
                            <span>${esc(op.etiqueta)}</span>
                        </label>`).join(''))}
                </div>
            </div>
        </article>`).join('');

    cont.querySelectorAll('input[type=radio]').forEach(radio => {
        radio.addEventListener('change', () => {
            const i = Number(radio.name.split('-')[1]);
            listaAsistencia[i].estado = radio.value;
            sucio = true;
        });
    });

    document.getElementById('btn-guardar').disabled = false;
}

export async function init() {
    const sesion   = Casos.obtenerSesion.ejecutar();
    const selGrupo = document.getElementById('grupo');
    const btn      = document.getElementById('btn-guardar');

    // Carga de grupos según el rol (profesional → suyos, director → los del colegio)
    try {
        const grupos = await Casos.obtenerGruposDelUsuario.ejecutar(sesion);
        selGrupo.innerHTML = `<option value="">Seleccione un grupo…</option>` +
            grupos.map(g => `<option value="${esc(g.id)}">${esc(g.nombreGrupo)}</option>`).join('');
        selGrupo.disabled = false;
    } catch (e) {
        selGrupo.innerHTML = `<option value="">Error al cargar grupos</option>`;
        avisoError(e.message);
    }

    const fecha = document.getElementById('fecha');
    let grupoAnterior = '';
    let fechaAnterior = fecha.value;
    let turno = 0;
    const nombreGrupo = () => selGrupo.options[selGrupo.selectedIndex]?.text ?? '';
    // Una sola pregunta aunque el cambio llegue dos veces (ver agenda-diaria.page.js).
    let pregunta = null;
    const puedeDejar = () => {
        if (!sucio) return Promise.resolve(true);
        return pregunta ??= confirmar({
            titulo: 'Hay cambios sin guardar',
            parrafos: ['Cambió la asistencia de algunos niños y todavía no la ha guardado. Si sigue, se pierden.'],
            aceptar: 'Seguir sin guardar', cancelar: 'Volver a la lista',
        }).finally(() => { pregunta = null; });
    };

    /** Lee el grupo y lo registrado ese día, y pinta la lista. */
    const abrirLista = async () => {
        const cont = document.getElementById('lista-estudiantes');
        sucio = false;
        guardada = null;
        if (!selGrupo.value) {
            listaAsistencia = [];
            pintarAviso();
            cont.innerHTML = estadoVacio('Seleccione un grupo para ver los estudiantes.', 'groups');
            btn.disabled = true;
            return;
        }
        const mio = ++turno;
        document.getElementById('aviso-carga').innerHTML = '';
        cont.innerHTML = spinner('Cargando estudiantes…');
        btn.disabled = true;
        try {
            const r = await Casos.abrirRegistroDelDia.asistencia(selGrupo.value, fecha.value);
            if (mio !== turno) return;
            listaAsistencia = r.lista;
            guardada = r.guardada;
            pintarEstudiantes();
            pintarAviso(nombreGrupo(), r.sinLeer);
        } catch (e) {
            if (mio !== turno) return;
            cont.innerHTML = bloqueError(e.message);
            btn.disabled = true;
        }
    };

    selGrupo.addEventListener('change', async () => {
        if (!await puedeDejar()) { selGrupo.value = grupoAnterior; return; }
        grupoAnterior = selGrupo.value;
        await abrirLista();
    });

    fecha.addEventListener('change', async () => {
        if (!await puedeDejar()) { fecha.value = fechaAnterior; return; }
        fechaAnterior = fecha.value;
        await abrirLista();
    });

    btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
            const msg = await Casos.registrarAsistencia.ejecutar({
                sesion,
                fecha: fecha.value,
                estudiantes: listaAsistencia,
            });
            avisoExito(msg);
            sucio = false;
            // Se vuelve a leer: la franja pasa a "guardada hoy a las … por <quien guardó>".
            await abrirLista();
        } catch (e) {
            avisoError(e.message);
        } finally {
            btn.disabled = !listaAsistencia.length;
        }
    });
}
