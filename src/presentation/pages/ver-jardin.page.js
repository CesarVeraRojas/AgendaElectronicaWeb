/**
 * ver-jardin.page.js — Un jardín visto por soporte (2026-12-15): su estado
 * (prueba, activo, suspendido) con lo que se puede hacer, cuánto usa la app
 * (sólo cantidades), su dirección y una nota interna. Sólo web.
 *
 * Nada pasa solo: una prueba vencida sólo se avisa. Cada cambio pide
 * confirmación y después se relee todo del servidor.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { situacion, textoActividad, nuevoVencimiento, sumarDias, soloFecha, fechaBreve, fechaCompleta,
         consecuenciasDeSuspender, OPCIONES_MAS_DIAS, DIAS_PRUEBA } from '../../domain/entities/EstadoJardin.js';
import { enlaceWhatsapp }      from '../../domain/entities/Directorio.js';
import { html, crudo }         from '../components/html.js';
import { topBar, seccion, campoArea, spinner, estadoVacio, bloqueError } from '../components/ui.js';
import { pastilla, franja }    from '../components/estadoJardin.js';
import { abrirDialogo, confirmar } from '../components/dialogo.js';
import { avisoError, avisoExito }  from '../components/avisos.js';

let id = null;
let jardin = null;
let hoy = null;

export function render() {
    id = EstadoRuta.jardinId ?? null;
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Ver jardín', volverA: 'jardines' }))}
            <div class="page-content" id="ver-jardin">${crudo(id ? spinner('Cargando el jardín…')
                : estadoVacio('Elija el jardín desde la lista de jardines.', 'domain'))}</div>
        </div>`;
}

const boton = (accion, icono, texto, clase) => html`
    <button class="btn ${clase}" data-accion="${accion}">
        <span class="material-icons">${icono}</span><span class="btn__label">${texto}</span>
    </button>`;
const dato = (icono, texto) => html`<p class="jardin__dato"><span class="material-icons">${icono}</span>${texto}</p>`;

function seccionEstado() {
    const s = situacion(jardin, hoy);
    const suspender = boton('suspender', 'block', 'Suspender', 'btn--outlined cuenta__desactivar');
    const botones = {
        suspendido: [boton('activar', 'check_circle', 'Reactivar como activo', 'btn--primary'),
                     boton('prueba', 'hourglass_top', 'Reactivar en prueba', 'btn--outlined')],
        activo:     [boton('prueba', 'hourglass_top', 'Poner en prueba', 'btn--outlined'), suspender],
    }[s.clave] ?? [boton('activar', 'verified', 'Pasar a activo', 'btn--primary'),
                   boton('mas-dias', 'more_time', 'Dar más días', 'btn--outlined'), suspender];
    return html`
        <section class="card card--section">
            <div class="jardin__cabeza"><h2 class="card__title">${jardin.nombre}</h2>${crudo(pastilla(s))}</div>
            <div class="card__body">
                ${crudo(franja(s.aviso))}
                ${crudo(s.avance !== null && s.clave !== 'programada' ? html`
                    <div class="medidor" role="img" aria-label="Ha pasado el ${s.avance} % de la prueba"><div class="medidor__valor medidor__valor--${s.clave}" style="width:${s.avance}%"></div></div>
                    <p class="jardin__pie">Empezó el ${fechaBreve(jardin.pruebaInicio)}.</p>` : '')}
                ${crudo(s.clave === 'suspendido' && jardin.motivoSuspension ? dato('notes', `Motivo: ${jardin.motivoSuspension}`) : '')}
                ${crudo(s.clave === 'activo' ? dato('verified', 'Cliente activo, sin fecha de vencimiento.') : '')}
                <div class="acciones-fila acciones-fila--envuelve">${crudo(botones.join(''))}</div>
            </div>
        </section>`;
}

const medida = (texto, n, total) => {
    const p = total ? Math.round(n / total * 100) : 0;
    return html`
        <div class="uso-fila">
            <div class="uso-fila__texto"><span>${texto}</span><b>${n} de ${total}</b></div>
            <div class="medidor" aria-hidden="true"><div class="medidor__valor medidor__valor--${p >= 50 ? 'bien' : 'pronto'}" style="width:${p}%"></div></div>
        </div>`;
};
const cifra = (n, texto) => html`<div class="uso-cifra"><b>${n}</b><span>${texto}</span></div>`;

function contenidoUso(u) {
    return html`
        ${crudo(medida('Profesionales que ya entraron', u.profesionalesEntraron, u.profesionales))}
        ${crudo(medida('Acudientes que ya entraron', u.acudientesEntraron, u.acudientes))}
        <div class="uso-cifras">
            ${crudo(cifra(u.diasConAgenda, u.diasConAgenda === 1 ? 'día con agenda en los últimos 7' : 'días con agenda en los últimos 7'))}
            ${crudo(cifra(u.fotos, u.fotos === 1 ? 'foto en los últimos 7 días' : 'fotos en los últimos 7 días'))}
            ${crudo(cifra(u.circulares, u.circulares === 1 ? 'circular en los últimos 30 días' : 'circulares en los últimos 30 días'))}
        </div>
        ${crudo(dato('schedule', textoActividad(u.ultimaActividad, hoy)))}
        <p class="jardin__pie">Sólo cantidades: aquí no se ven nombres, fotos ni datos de los niños.</p>`;
}

function seccionDirectores() {
    const uno = (d) => {
        const wa = enlaceWhatsapp(d.telefono);
        return html`
            ${crudo(dato('badge', d.nombre))}
            ${crudo(dato('mail', d.email))}
            ${crudo(d.telefono ? dato('phone', d.telefono) : '')}
            ${crudo(wa ? html`<div class="acciones-fila"><a class="btn btn--whatsapp" href="${wa}" target="_blank" rel="noopener noreferrer">
                <span class="material-icons">chat</span><span class="btn__label">WhatsApp</span></a></div>` : '')}`;
    };
    return seccion(jardin.directores.length > 1 ? 'Directores' : 'Director o directora', html`
        ${crudo(jardin.directores.length ? jardin.directores.map(uno).join('') : dato('badge', 'Sin director'))}
        <div class="acciones-fila">${crudo(boton('editar', 'edit', 'Editar datos', 'btn--outlined'))}</div>`);
}

async function cargar() {
    const caja = document.getElementById('ver-jardin');
    if (!caja) return;
    try {
        const r = await Casos.administrarJardines.ver(id);
        if (!document.body.contains(caja)) return;
        if (!r) { caja.innerHTML = bloqueError('Ese jardín ya no existe.'); return; }
        jardin = r.jardin;
        hoy = r.hoy;
        caja.innerHTML = html`
            ${crudo(seccionEstado())}
            ${crudo(seccion('Uso del jardín', '<div id="uso"></div>'))}
            ${crudo(seccionDirectores())}
            ${crudo(seccion('Nota interna', html`
                ${crudo(campoArea({ id: 'nota', etiqueta: 'Sólo la ve soporte', filas: 3, valor: jardin.nota ?? '' }))}
                <div class="acciones-fila">${crudo(boton('nota', 'save', 'Guardar nota', 'btn--outlined'))}</div>`))}`;
    } catch (e) {
        caja.innerHTML = bloqueError(e.message);
        return;
    }
    // Aparte: si el uso falla, lo demás sigue sirviendo.
    const uso = document.getElementById('uso');
    uso.innerHTML = spinner('Contando…');
    try { uso.innerHTML = contenidoUso(await Casos.administrarJardines.uso(id)); }
    catch (e) { uso.innerHTML = bloqueError(e.message); }
}

/** Elegir un vencimiento: 7, 15 o 30 días, u otra fecha. Devuelve la fecha o null. */
async function elegirVencimiento({ titulo, parrafo, aceptar, base, dias }) {
    const fechaDe = (n) => nuevoVencimiento(base, n, hoy);
    const cuerpo = html`
        <div class="filtros" id="dias">
            ${crudo(OPCIONES_MAS_DIAS.map(n => html`<button type="button" class="filtro${n === dias ? ' filtro--activo' : ''}" data-dias="${n}">${n} días</button>`).join(''))}
            <button type="button" class="filtro" data-dias="otra">Elegir fecha</button>
        </div>
        <div class="field" id="otra-fecha" hidden>
            <label class="field__label" for="fin">Vence el</label>
            <input class="field__input" type="date" id="fin" value="${fechaDe(dias)}" min="${sumarDias(hoy, 1)}">
        </div>
        <div id="vence"></div>`;
    const promesa = abrirDialogo({
        titulo, parrafos: [parrafo], cuerpo, leer: (el) => el.querySelector('#fin').value,
        botones: [{ texto: 'Cancelar', valor: null }, { texto: aceptar, valor: 'si' }],
    });
    const velo = document.querySelector('.velo:last-of-type');
    const fin = velo.querySelector('#fin');
    const pintar = () => {
        velo.querySelector('#vence').innerHTML = soloFecha(fin.value)
            ? franja({ tono: 'azul', icono: 'event', fuerte: `Vencerá el ${fechaCompleta(fin.value)}.`, texto: '' }) : '';
    };
    velo.querySelector('#dias').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-dias]');
        if (!b) return;
        velo.querySelectorAll('[data-dias]').forEach(x => x.classList.toggle('filtro--activo', x === b));
        const otra = b.dataset.dias === 'otra';
        velo.querySelector('#otra-fecha').hidden = !otra;
        if (!otra) fin.value = fechaDe(Number(b.dataset.dias));
        pintar();
    });
    fin.addEventListener('input', pintar);
    pintar();
    const { valor, datos } = await promesa;
    return valor === 'si' ? datos : null;
}

const acciones = {
    async activar() {
        const suspendido = jardin.estado === 'suspendido';
        const si = await confirmar({
            titulo: suspendido ? `¿Reactivar ${jardin.nombre}?` : `¿Pasar ${jardin.nombre} a activo?`,
            parrafos: [suspendido
                ? 'Todos vuelven a entrar con su contraseña de siempre. Queda como cliente activo, sin fecha de vencimiento.'
                : 'Deja de estar en prueba y no tendrá fecha de vencimiento. Nada cambia para la dirección, las profesionales ni las familias.'],
            aceptar: suspendido ? 'Sí, reactivar' : 'Sí, pasar a activo',
        });
        if (!si) return null;
        await Casos.administrarJardines.activar(id);
        return `${jardin.nombre} quedó activo.`;
    },
    async 'mas-dias'() {
        const fin = await elegirVencimiento({
            titulo: 'Dar más días de prueba', aceptar: 'Guardar', base: jardin.pruebaFin, dias: 15,
            parrafo: `${jardin.nombre}. Vencimiento actual: ${fechaBreve(jardin.pruebaFin)}.`,
        });
        if (fin === null) return null;
        await Casos.administrarJardines.ponerEnPrueba(id, { inicio: soloFecha(jardin.pruebaInicio) ?? hoy, fin }, hoy);
        return `La prueba ahora vence el ${fechaCompleta(fin)}.`;
    },
    async prueba() {
        const fin = await elegirVencimiento({
            titulo: `Poner ${jardin.nombre} en prueba`, aceptar: 'Poner en prueba', base: null, dias: DIAS_PRUEBA,
            parrafo: jardin.estado === 'suspendido' ? 'La prueba empieza hoy y todos vuelven a entrar con su contraseña de siempre.'
                                                    : 'La prueba empieza hoy. Nadie pierde el acceso.',
        });
        if (fin === null) return null;
        await Casos.administrarJardines.ponerEnPrueba(id, { inicio: hoy, fin }, hoy);
        return `${jardin.nombre} está en prueba hasta el ${fechaCompleta(fin)}.`;
    },
    async suspender() {
        const { valor, datos } = await abrirDialogo({
            titulo: `¿Suspender ${jardin.nombre}?`,
            cuerpo: html`
                <ul class="lista-consecuencias">${crudo(consecuenciasDeSuspender(jardin).map(t => html`<li>${t}</li>`).join(''))}</ul>
                <div class="field">
                    <label class="field__label" for="motivo">Motivo (sólo lo ve soporte)</label>
                    <input class="field__input" id="motivo" maxlength="255">
                </div>`,
            leer: (el) => el.querySelector('#motivo').value,
            botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Sí, suspender', valor: 'si', clase: 'btn--peligro' }],
        });
        if (valor !== 'si') return null;
        await Casos.administrarJardines.suspender(id, datos);
        return `${jardin.nombre} quedó suspendido.`;
    },
};

export async function init() {
    if (!id) return;
    document.getElementById('ver-jardin').addEventListener('click', async (ev) => {
        const b = ev.target.closest('[data-accion]');
        if (!b || b.disabled) return;
        const accion = b.dataset.accion;
        if (accion === 'editar') { navegar('editar-jardin', { jardin }); return; }
        b.disabled = true;
        try {
            if (accion === 'nota') {
                // Sin recargar: lo demás no cambia.
                await Casos.administrarJardines.guardarNota(id, document.getElementById('nota').value);
                avisoExito('Nota guardada.');
            } else {
                const hecho = await acciones[accion]();
                if (hecho) { avisoExito(hecho); await cargar(); }
            }
        } catch (e) {
            avisoError(e.message);
        } finally {
            b.disabled = false;
        }
    });
    await cargar();
}
