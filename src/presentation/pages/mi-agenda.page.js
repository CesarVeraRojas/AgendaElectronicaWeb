/**
 * mi-agenda.page.js — La agenda personal del director (2026-12-11).
 *
 * Tres vistas: "Día" (la que abre, en hoy), "Semana" (de lunes a domingo) y
 * "Mes" (la cuadrícula; tocar un día abre ese día). En cada día salen sus
 * actividades —con una casilla para marcarlas como hechas; tocarlas abre la
 * edición— y, SÓLO PARA CONSULTA, los eventos del jardín de ese día.
 *
 * La vista y el día que se miraban se conservan al volver del formulario.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { diaLegible, semanasDelMes, tituloDelMes, sumarDias, colorDeEvento, textoParaQuien,
         horaLegible } from '../../domain/entities/Evento.js';
import { itemsDelDia, semanaDe, tituloSemana, textoHoraActividad, textoPendientes,
         TEXTO_DIA_LIBRE, TEXTO_EVENTO_DEL_JARDIN } from '../../domain/entities/MiAgenda.js';
import { html, crudo }         from '../components/html.js';
import { topBar, spinner, bloqueError } from '../components/ui.js';
import { avisoError }          from '../components/avisos.js';

let vista = 'dia';
let fecha = null;          // el día que se mira (en Semana y Mes, uno de ese rango)
let hoy = null;
let agenda = null;         // lo último cargado (MiAgenda)

export function render() {
    if (EstadoRuta.irA) { fecha = EstadoRuta.irA; vista = vista === 'mes' ? 'dia' : vista; }
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Mi agenda', volverA: 'menu' }))}
            <div class="page-content">
                <div class="vista-tabs" role="tablist">
                    ${crudo(['dia', 'semana', 'mes'].map(v => html`
                        <button class="vista-tab${v === vista ? ' vista-tab--activa' : ''}" data-vista="${v}" role="tab"
                                aria-selected="${String(v === vista)}">${{ dia: 'Día', semana: 'Semana', mes: 'Mes' }[v]}</button>`).join(''))}
                </div>
                <div class="calendario__cabecera">
                    <button class="topbar__icon calendario__flecha" id="ag-anterior" aria-label="Anterior"><span class="material-icons">chevron_left</span></button>
                    <h2 class="calendario__titulo" id="ag-titulo"></h2>
                    <button class="topbar__icon calendario__flecha" id="ag-siguiente" aria-label="Siguiente"><span class="material-icons">chevron_right</span></button>
                </div>
                <button class="btn btn--outlined agenda-hoy" id="ag-hoy" hidden>
                    <span class="material-icons">today</span><span class="btn__label">Volver a hoy</span>
                </button>
                <div id="contenido-agenda">${crudo(spinner('Cargando su agenda…'))}</div>
            </div>
            <button class="fab fab--extendida" id="btn-nueva-actividad" title="Nueva actividad" aria-label="Nueva actividad" hidden>
                <span class="material-icons">add</span><span>Nueva actividad</span>
            </button>
        </div>`;
}

/** El rango que pide cada vista. */
function rango() {
    if (vista === 'dia') return { desde: fecha, hasta: fecha };
    if (vista === 'semana') { const d = semanaDe(fecha); return { desde: d[0], hasta: d[6] }; }
    const s = semanasDelMes(+fecha.slice(0, 4), +fecha.slice(5, 7), [], null);
    return { desde: s[0][0].fecha, hasta: s.at(-1)[6].fecha };
}

function titulo() {
    if (vista === 'dia') return diaLegible(fecha, hoy);
    if (vista === 'semana') return tituloSemana(semanaDe(fecha), hoy);
    return tituloDelMes(+fecha.slice(0, 4), +fecha.slice(5, 7));
}

/** Una actividad: casilla de hecha + cuerpo que abre la edición. */
function tarjetaActividad(a) {
    return html`
        <article class="evento-card actividad-card${a.hecha ? ' actividad-card--hecha' : ''}" style="--color-evento: ${colorDeEvento(a.color)}">
            <label class="actividad-card__check" title="${a.hecha ? 'Marcar como pendiente' : 'Marcar como hecha'}">
                <input type="checkbox" data-marcar="${a.id}" ${crudo(a.hecha ? 'checked' : '')}
                       aria-label="${a.hecha ? 'Hecha' : 'Pendiente'}: ${a.titulo}" />
            </label>
            <div class="actividad-card__cuerpo" data-actividad="${a.id}" role="button" tabindex="0">
                <p class="evento-card__cuando">${textoHoraActividad(a)}</p>
                <p class="evento-card__titulo">${a.titulo}</p>
                <p class="evento-card__meta">
                    <span class="evento-chip">${a.categoriaNombre}</span>
                    ${crudo(a.lugar ? html`${a.lugar}` : '')}${crudo(a.hecha ? ' · Hecha' : '')}
                </p>
            </div>
        </article>`;
}

/** Un evento del jardín, sólo para consulta. */
function tarjetaEventoJardin(ev, dia) {
    const varios = ev.fechaFin !== ev.fechaInicio;
    const cuando = (!ev.horaInicio || (varios && dia !== ev.fechaInicio)) ? 'Todo el día'
        : ev.horaFin && !varios ? `${horaLegible(ev.horaInicio)} – ${horaLegible(ev.horaFin)}` : horaLegible(ev.horaInicio);
    return html`
        <article class="evento-card evento-card--consulta" style="--color-evento: ${colorDeEvento(ev.color)}">
            <p class="evento-card__cuando">${cuando}</p>
            <p class="evento-card__titulo">${ev.titulo}</p>
            <p class="evento-card__meta">
                <span class="evento-chip evento-chip--consulta"><span class="material-icons">event</span>${TEXTO_EVENTO_DEL_JARDIN}</span>
                ${ev.tipoNombre} · ${textoParaQuien(ev)}${crudo(ev.lugar ? html` · ${ev.lugar}` : '')}
            </p>
        </article>`;
}

function listaDelDia(dia) {
    const items = itemsDelDia(dia, agenda.actividades, agenda.eventos);
    if (!items.length) return html`<p class="evento-vacio">${TEXTO_DIA_LIBRE}</p>`;
    return items.map(({ tipo, item }) => tipo === 'evento' ? tarjetaEventoJardin(item, dia) : tarjetaActividad(item)).join('');
}

function pintar(cont) {
    document.getElementById('ag-titulo').textContent = titulo();
    const { desde, hasta } = rango();
    document.getElementById('ag-hoy').hidden = hoy >= desde && hoy <= hasta;

    if (vista === 'dia') {
        const pend = textoPendientes(agenda.actividades.filter(a => a.fecha === fecha));
        cont.innerHTML = (pend ? html`<p class="agenda-resumen">${pend}</p>` : '') + listaDelDia(fecha);
        return;
    }
    if (vista === 'semana') {
        cont.innerHTML = semanaDe(fecha).map(d => html`
            <section class="agenda-dia${d === hoy ? ' agenda-dia--hoy' : ''}">
                <h3 class="agenda-dia__titulo"><button class="agenda-dia__ir" data-ir="${d}">${diaLegible(d, hoy)}</button></h3>
                ${crudo(listaDelDia(d))}
            </section>`).join('');
        return;
    }
    const semanas = semanasDelMes(+fecha.slice(0, 4), +fecha.slice(5, 7), [], hoy);
    const celdas = semanas.flat().map(d => {
        const items = itemsDelDia(d.fecha, agenda.actividades, agenda.eventos);
        const pendientes = items.filter(x => !(x.tipo === 'actividad' && x.item.hecha));
        return html`
            <button class="calendario__dia${d.delMes ? '' : ' calendario__dia--fuera'}${d.esHoy ? ' calendario__dia--hoy' : ''}"
                    data-ir="${d.fecha}" aria-label="${diaLegible(d.fecha, hoy)}${items.length ? `, ${items.length} anotada(s)` : ''}">
                <span class="calendario__num">${+d.fecha.slice(8, 10)}</span>
                <span class="calendario__puntos">${crudo(pendientes.slice(0, 3).map(x =>
                    `<i style="background:${colorDeEvento(x.item.color)}"></i>`).join(''))}</span>
            </button>`;
    }).join('');
    cont.innerHTML = html`
        <div class="calendario" role="grid">
            ${crudo(['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span class="calendario__semana">${x}</span>`).join(''))}
            ${crudo(celdas)}
        </div>
        <p class="evento-vacio">Toque un día para ver lo que tiene anotado.</p>`;
}

export async function init() {
    const cont = document.getElementById('contenido-agenda');
    const fab  = document.getElementById('btn-nueva-actividad');

    const cargar = async () => {
        cont.innerHTML = spinner('Cargando su agenda…');
        try {
            if (!fecha) {
                // La primera vez: el servidor dice qué día es hoy en el jardín.
                agenda = await Casos.administrarMiAgenda.listar();
                hoy = agenda.hoy;
                fecha = hoy;
            } else {
                agenda = await Casos.administrarMiAgenda.listar(rango());
                hoy = agenda.hoy ?? hoy;
            }
            fab.hidden = false;
            pintar(cont);
        } catch (e) {
            cont.innerHTML = bloqueError(e.message);
        }
    };

    const mover = (paso) => {
        if (vista === 'dia') fecha = sumarDias(fecha, paso);
        else if (vista === 'semana') fecha = sumarDias(fecha, 7 * paso);
        else {
            const m = +fecha.slice(5, 7) + paso;
            const anio = +fecha.slice(0, 4) + (m < 1 ? -1 : m > 12 ? 1 : 0);
            fecha = `${anio}-${String(((m + 11) % 12) + 1).padStart(2, '0')}-01`;
        }
        cargar();
    };

    document.querySelector('.vista-tabs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-vista]');
        if (!b || !fecha) return;
        vista = b.dataset.vista;
        document.querySelectorAll('.vista-tab').forEach(t => {
            t.classList.toggle('vista-tab--activa', t === b);
            t.setAttribute('aria-selected', String(t === b));
        });
        cargar();
    });
    document.getElementById('ag-anterior').addEventListener('click', () => fecha && mover(-1));
    document.getElementById('ag-siguiente').addEventListener('click', () => fecha && mover(1));
    document.getElementById('ag-hoy').addEventListener('click', () => { fecha = hoy; cargar(); });
    // La fecha que trae el formulario: el día que se mira; en Semana y Mes, hoy
    // si cae en lo que se ve.
    fab.addEventListener('click', () => {
        const { desde, hasta } = rango();
        const dia = vista === 'dia' || hoy < desde || hoy > hasta ? fecha : hoy;
        navegar('editar-actividad', { fecha: dia, categorias: agenda?.categorias, hoy });
    });

    const abrir = (id) => {
        const a = agenda.actividades.find(x => x.id === Number(id));
        if (a) navegar('editar-actividad', { actividad: a, categorias: agenda.categorias, hoy });
    };
    cont.addEventListener('click', (e) => {
        const ir = e.target.closest('[data-ir]');
        if (ir) {
            fecha = ir.dataset.ir;
            vista = 'dia';
            document.querySelectorAll('.vista-tab').forEach(t => {
                const activa = t.dataset.vista === 'dia';
                t.classList.toggle('vista-tab--activa', activa);
                t.setAttribute('aria-selected', String(activa));
            });
            cargar();
            return;
        }
        const cuerpo = e.target.closest('[data-actividad]');
        if (cuerpo) abrir(cuerpo.dataset.actividad);
    });
    cont.addEventListener('keydown', (e) => {
        const cuerpo = e.target.closest('[data-actividad]');
        if (cuerpo && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); abrir(cuerpo.dataset.actividad); }
    });
    cont.addEventListener('change', async (e) => {
        const casilla = e.target.closest('[data-marcar]');
        if (!casilla) return;
        casilla.disabled = true;
        try {
            const actualizada = await Casos.administrarMiAgenda.marcar(Number(casilla.dataset.marcar), casilla.checked);
            agenda.actividades = agenda.actividades.map(a => a.id === actualizada.id ? actualizada : a);
            pintar(cont);
        } catch (err) {
            casilla.checked = !casilla.checked;
            casilla.disabled = false;
            avisoError(err.message);
        }
    });

    await cargar();
}
