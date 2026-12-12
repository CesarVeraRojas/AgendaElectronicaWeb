/**
 * agenda-diaria.page.js — Registro de la agenda diaria del estudiante.
 * Espejo de: AgendaDiariaScreen.kt + AgendaDiariaViewModel.kt
 *
 * Es el formulario más extenso de la aplicación. Las listas de opciones NO se
 * escriben aquí: vienen de domain/entities/AgendaDiaria.js, para que web y
 * Android guarden exactamente los mismos textos en la base de datos.
 *
 * Abrir lo ya guardado (2026-12-12): al tocar a un niño se lee su agenda de esa
 * fecha. Si tiene, el formulario sale cargado, con una franja verde que dice
 * quién la guardó y cuándo, y el botón dice "Guardar cambios"; si no, franja
 * gris "Agenda nueva" y el formulario vacío. Antes de cambiar de niño, de grupo
 * o de fecha con cambios sin guardar, se pregunta.
 */
import { avatarNino } from '../components/avatarNino.js';
import { nombresCortos, TEXTO_YA_TIENE_AGENDA } from '../../domain/entities/FotoPerfil.js';
import { Casos }            from '../../core/container.js';
import {
    OPCIONES_ALIMENTACION, OPCIONES_SI_NO, OPCIONES_ESTADO_ANIMO,
    OPCIONES_COMPETENCIAS, OPCIONES_EN_LA_CLASE, OPCIONES_ROL_SOCIAL,
} from '../../domain/entities/AgendaDiaria.js';
import { html, esc, crudo } from '../components/html.js';
import { topBar, seccion, campoSelect, campoTexto, campoArea, botonPrimario, grupoRadios, grupoCheckboxes } from '../components/ui.js';
import { hoyIso }           from '../components/formato.js';
import { avisoError, avisoExito } from '../components/avisos.js';
import { confirmar } from '../components/dialogo.js';
import { avisoAgendaGuardada, avisoAgendaNueva, confirmacionSinGuardar,
         BOTON_GUARDAR_CAMBIOS, BOTON_GUARDAR_AGENDA } from '../../domain/entities/RegistroGuardado.js';

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Agenda Diaria', volverA: 'menu' }))}
            <div class="page-content">
                ${crudo(seccion('Seleccionar Grupo y Estudiante', `
                    <div class="row-fields">
                        ${campoSelect({ id: 'grupo',      etiqueta: 'Grupo',      opciones: [], placeholder: 'Cargando…', deshabilitado: true })}
                        ${campoSelect({ id: 'estudiante', etiqueta: 'Estudiante', opciones: [], placeholder: 'Seleccione un grupo primero', deshabilitado: true })}
                    </div>
                    <div id="selector-ninos" class="selector-ninos" hidden></div>
                    <div id="aviso-carga" aria-live="polite"></div>
                    ${campoTexto({ id: 'fecha', etiqueta: 'Fecha del día', tipo: 'date', valor: hoyIso() })}`))}

                ${crudo(seccion('ALIMENTACIÓN', `
                    ${grupoRadios({ nombre: 'snack_am',  opciones: OPCIONES_ALIMENTACION, subtitulo: 'Snack AM' })}
                    ${grupoRadios({ nombre: 'almuerzo',  opciones: OPCIONES_ALIMENTACION, subtitulo: 'Almuerzo' })}
                    ${grupoRadios({ nombre: 'snack_pm',  opciones: OPCIONES_ALIMENTACION, subtitulo: 'Snack PM' })}`))}

                ${crudo(seccion('CONTROL DE ESFÍNTERES', `
                    ${grupoRadios({ nombre: 'miccion',      opciones: OPCIONES_SI_NO, subtitulo: 'Micción' })}
                    ${grupoRadios({ nombre: 'deposicion',   opciones: OPCIONES_SI_NO, subtitulo: 'Deposición' })}
                    ${grupoRadios({ nombre: 'cambio_panal', opciones: OPCIONES_SI_NO, subtitulo: 'Cambio de Pañal' })}`))}

                ${crudo(seccion('ESTADO DE ÁNIMO',
                    grupoCheckboxes({ nombre: 'animo', opciones: OPCIONES_ESTADO_ANIMO })))}

                ${crudo(seccion('DESARROLLO DE COMPETENCIAS',
                    grupoRadios({ nombre: 'competencias', opciones: OPCIONES_COMPETENCIAS })))}

                ${crudo(seccion('EN LA CLASE',
                    grupoRadios({ nombre: 'en_clase', opciones: OPCIONES_EN_LA_CLASE })))}

                ${crudo(seccion('ROL SOCIAL',
                    grupoRadios({ nombre: 'rol_social', opciones: OPCIONES_ROL_SOCIAL })))}

                ${crudo(seccion('COMENTARIOS DEL DÍA',
                    campoArea({ id: 'comentarios', etiqueta: 'Detalle', filas: 5 })))}

                ${crudo(botonPrimario({ id: 'btn-guardar', texto: 'Guardar Agenda Diaria', deshabilitado: true }))}
            </div>
        </div>`;
}

/** Lee el radio marcado de un grupo; null si ninguno. */
const radioMarcado = (nombre) =>
    document.querySelector(`input[name="${nombre}"]:checked`)?.value ?? null;

/** Lee todas las casillas marcadas de un grupo. */
const casillasMarcadas = (nombre) =>
    [...document.querySelectorAll(`input[name="${nombre}"]:checked`)].map(c => c.value);

/**
 * Selector con fotos (2026-12-11): se elige al niño tocando su foto, y una ✓
 * verde marca a los que ya tienen la agenda de la fecha elegida. La lista
 * desplegable sigue en la página, oculta: es la que guarda la elección, así
 * el resto de la pantalla no cambia.
 */
let ninosDelGrupo = [];
let conAgenda = new Set();

function pintarSelector(selEstudiante) {
    const cont = document.getElementById('selector-ninos');
    const grupoElegido = Boolean(document.getElementById('grupo')?.value);
    cont.hidden = !grupoElegido;
    if (!ninosDelGrupo.length) {
        cont.innerHTML = grupoElegido ? '<p class="selector-ninos__vacio">No hay estudiantes en este grupo.</p>' : '';
        return;
    }
    const cortos = nombresCortos(ninosDelGrupo);
    cont.innerHTML = html`
        <label class="field__label">Toque al niño</label>
        <div class="selector-ninos__grilla">${crudo(ninosDelGrupo.map(n => {
            const sel = String(n.id) === String(selEstudiante.value);
            const hecho = conAgenda.has(Number(n.id));
            return html`
                <button type="button" class="selector-ninos__nino${crudo(sel ? ' selector-ninos__nino--sel' : '')}${crudo(hecho ? ' selector-ninos__nino--hecho' : '')}"
                        data-nino="${n.id}" aria-pressed="${sel ? 'true' : 'false'}"
                        aria-label="${n.nombreCompleto}${hecho ? ', ' + TEXTO_YA_TIENE_AGENDA : ''}">
                    ${crudo(avatarNino(n, 'nino__avatar--selector'))}
                    <span>${cortos.get(String(n.id))}</span>
                </button>`;
        }).join(''))}</div>
        ${crudo(conAgenda.size ? html`<p class="selector-ninos__leyenda"><span class="material-icons">check_circle</span>${TEXTO_YA_TIENE_AGENDA}</p>` : '')}`;
}

/** Nombres de los campos del formulario (radios y casillas). */
const RADIOS = ['snack_am', 'almuerzo', 'snack_pm', 'miccion', 'deposicion', 'cambio_panal',
                'competencias', 'en_clase', 'rol_social'];

/** Pone en el formulario una agenda guardada, o lo vacía si es null. */
function llenarFormulario(agenda) {
    const valores = {
        snack_am: agenda?.alimentacionSnackAM, almuerzo: agenda?.alimentacionAlmuerzo, snack_pm: agenda?.alimentacionSnackPM,
        miccion: agenda?.controlEsfinteresMiccion, deposicion: agenda?.controlEsfinteresDeposicion,
        cambio_panal: agenda?.controlEsfinteresCambioPanal, competencias: agenda?.desarrolloCompetencias,
        en_clase: agenda?.enLaClase, rol_social: agenda?.rolSocial,
    };
    for (const nombre of RADIOS) {
        document.querySelectorAll(`input[name="${nombre}"]`).forEach(i => { i.checked = valores[nombre] != null && i.value === valores[nombre]; });
    }
    const animo = agenda?.estadoAnimo ?? [];
    document.querySelectorAll('input[name="animo"]').forEach(i => { i.checked = animo.includes(i.value); });
    document.getElementById('comentarios').value = agenda?.comentariosDelDia ?? '';
}

/** La franja verde (guardada) o gris (nueva); vacía si no hay niño elegido. */
function pintarAviso(aviso, tipo) {
    const cont = document.getElementById('aviso-carga');
    if (!aviso) { cont.innerHTML = ''; return; }
    cont.innerHTML = html`
        <div class="aviso-carga aviso-carga--${crudo(tipo)}">
            <span class="material-icons">${tipo === 'guardada' ? 'check_circle' : 'edit_note'}</span>
            <div><b>${aviso.titulo}</b>${aviso.texto}</div>
        </div>`;
}

export async function init() {
    const sesion        = Casos.obtenerSesion.ejecutar();
    const selGrupo      = document.getElementById('grupo');
    const selEstudiante = document.getElementById('estudiante');
    const btn           = document.getElementById('btn-guardar');
    const fecha         = document.getElementById('fecha');
    const etiquetaBtn   = btn.querySelector('.btn__label');
    ninosDelGrupo = [];
    conAgenda = new Set();
    selEstudiante.closest('.field').style.display = 'none';

    let sucio = false;            // ¿hay cambios sin guardar en el formulario?
    let cargando = 0;             // para descartar respuestas que llegan tarde
    let grupoAnterior = '';
    let fechaAnterior = fecha.value;

    const ninoElegido = () => ninosDelGrupo.find(n => String(n.id) === String(selEstudiante.value)) ?? null;
    const refrescarBoton = () => { btn.disabled = !selEstudiante.value; };
    const refrescarChulos = async () => {
        conAgenda = await Casos.consultarAgendasDelDia.ejecutar(selGrupo.value, fecha.value);
        pintarSelector(selEstudiante);
    };
    /**
     * true si se puede seguir: no hay cambios, o la profesora acepta perderlos.
     * Si llega otro aviso mientras pregunta (el navegador puede mandar el cambio
     * de fecha dos veces), comparte la misma pregunta en vez de abrir otra.
     */
    let pregunta = null;
    const puedeDejar = () => {
        if (!sucio || !ninoElegido()) return Promise.resolve(true);
        return pregunta ??= confirmar(confirmacionSinGuardar(ninoElegido())).finally(() => { pregunta = null; });
    };

    /** Lee la agenda del niño elegido en la fecha y la pone en el formulario. */
    const abrirAgenda = async () => {
        const nino = ninoElegido();
        sucio = false;
        if (!nino) { llenarFormulario(null); pintarAviso(null); etiquetaBtn.textContent = BOTON_GUARDAR_AGENDA; refrescarBoton(); return; }
        const turno = ++cargando;
        btn.disabled = true;
        document.getElementById('aviso-carga').innerHTML = '<p class="selector-ninos__vacio">Cargando la agenda…</p>';
        try {
            const agenda = await Casos.abrirRegistroDelDia.agenda(nino.id, fecha.value);
            if (turno !== cargando) return;
            llenarFormulario(agenda);
            if (agenda) {
                pintarAviso(avisoAgendaGuardada(nino, agenda, hoyIso()), 'guardada');
                etiquetaBtn.textContent = BOTON_GUARDAR_CAMBIOS;
                conAgenda.add(Number(nino.id));
            } else {
                pintarAviso(avisoAgendaNueva(nino), 'nueva');
                etiquetaBtn.textContent = BOTON_GUARDAR_AGENDA;
                conAgenda.delete(Number(nino.id));
            }
            pintarSelector(selEstudiante);
        } catch (e) {
            if (turno !== cargando) return;
            // Sin poder leerla, el formulario queda vacío como antes de este cambio.
            llenarFormulario(null);
            pintarAviso({ titulo: 'No se pudo abrir la agenda guardada', texto: `${e.message} Si guarda, reemplaza la de este día.` }, 'nueva');
            etiquetaBtn.textContent = BOTON_GUARDAR_AGENDA;
        }
        sucio = false;
        refrescarBoton();
    };

    try {
        const grupos = await Casos.obtenerGruposDelUsuario.ejecutar(sesion);
        selGrupo.innerHTML = `<option value="">Seleccione un grupo…</option>` +
            grupos.map(g => `<option value="${esc(g.id)}">${esc(g.nombreGrupo)}</option>`).join('');
        selGrupo.disabled = false;
    } catch (e) {
        avisoError(e.message);
    }

    // Cualquier cambio en el formulario (no en grupo ni fecha) lo deja "sucio".
    document.querySelector('.page-content').addEventListener('change', (e) => {
        if (e.target.matches('input[type=radio], input[type=checkbox]')) sucio = true;
    });
    document.getElementById('comentarios').addEventListener('input', () => { sucio = true; });

    selGrupo.addEventListener('change', async () => {
        if (!await puedeDejar()) { selGrupo.value = grupoAnterior; return; }
        grupoAnterior = selGrupo.value;
        selEstudiante.innerHTML = `<option value="">Cargando…</option>`;
        selEstudiante.disabled = true;
        await abrirAgenda();

        ninosDelGrupo = [];
        conAgenda = new Set();
        pintarSelector(selEstudiante);
        if (selGrupo.value) document.getElementById('selector-ninos').innerHTML = '<p class="selector-ninos__vacio">Cargando niños…</p>';
        if (!selGrupo.value) {
            selEstudiante.innerHTML = `<option value="">Seleccione un grupo primero</option>`;
            return;
        }

        try {
            const estudiantes = await Casos.obtenerEstudiantesPorGrupo.ejecutar(selGrupo.value);
            selEstudiante.innerHTML = estudiantes.length
                ? `<option value="">Seleccione un estudiante…</option>` +
                  estudiantes.map(e => `<option value="${esc(e.id)}">${esc(e.nombreCompleto)}</option>`).join('')
                : `<option value="">No hay estudiantes en este grupo</option>`;
            selEstudiante.disabled = !estudiantes.length;
            ninosDelGrupo = estudiantes;
            await refrescarChulos();
        } catch (e) {
            selEstudiante.innerHTML = `<option value="">Error al cargar</option>`;
            avisoError(e.message);
        }
    });

    fecha.addEventListener('change', async () => {
        if (!await puedeDejar()) { fecha.value = fechaAnterior; return; }
        fechaAnterior = fecha.value;
        await refrescarChulos();
        await abrirAgenda();
    });

    document.getElementById('selector-ninos').addEventListener('click', async (e) => {
        const b = e.target.closest('[data-nino]');
        if (!b || b.dataset.nino === String(selEstudiante.value)) return;
        if (!await puedeDejar()) return;
        selEstudiante.value = b.dataset.nino;
        pintarSelector(selEstudiante);
        await abrirAgenda();
    });

    btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
            const msg = await Casos.guardarAgendaDiaria.ejecutar({
                sesion,
                estudianteId: selEstudiante.value,
                fecha:        fecha.value,
                campos: {
                    alimentacionSnackAM:          radioMarcado('snack_am'),
                    alimentacionAlmuerzo:         radioMarcado('almuerzo'),
                    alimentacionSnackPM:          radioMarcado('snack_pm'),
                    controlEsfinteresMiccion:     radioMarcado('miccion'),
                    controlEsfinteresDeposicion:  radioMarcado('deposicion'),
                    controlEsfinteresCambioPanal: radioMarcado('cambio_panal'),
                    estadoAnimo:                  casillasMarcadas('animo'),
                    desarrolloCompetencias:       radioMarcado('competencias'),
                    enLaClase:                    radioMarcado('en_clase'),
                    rolSocial:                    radioMarcado('rol_social'),
                    comentariosDelDia:            document.getElementById('comentarios').value,
                },
            });
            avisoExito(msg);
            sucio = false;
            // Se vuelve a leer: la franja pasa a "guardada hoy a las … por <quien guardó>".
            await abrirAgenda();
        } catch (e) {
            avisoError(e.message);
        } finally {
            refrescarBoton();
        }
    });
}
