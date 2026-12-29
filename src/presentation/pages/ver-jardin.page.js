/**
 * ver-jardin.page.js — Un jardín visto por soporte (2026-12-15): su estado
 * (prueba, activo, suspendido) con lo que se puede hacer, cuánto usa la app
 * (sólo cantidades), su logo, su dirección, las familias de otro jardín que
 * soporte autorizó y una nota interna. Sólo web.
 *
 * Nada pasa solo: una prueba vencida sólo se avisa. Cada cambio pide
 * confirmación y después se relee todo del servidor.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { situacion, textoActividad, nuevoVencimiento, sumarDias, soloFecha, fechaBreve, fechaCompleta,
         consecuenciasDeSuspender, OPCIONES_MAS_DIAS, DIAS_PRUEBA } from '../../domain/entities/EstadoJardin.js';
import { validarLogo, TIPOS_LOGO } from '../../domain/entities/Jardin.js';
import { CONFIRMACION_FAMILIA, textoJardinesDe, textoAutorizado, motivoParaNoAutorizar,
         queVeraLaDireccion } from '../../domain/entities/AcudienteAutorizado.js';
import { PARTES_JARDIN, tamano, porcentaje, textoCrecioJardin, textoMedido } from '../../domain/entities/Espacio.js';
import { inicialesAcudiente }  from '../../domain/entities/Matricula.js';
import { enlaceWhatsapp }      from '../../domain/entities/Directorio.js';
import { html, crudo }         from '../components/html.js';
import { topBar, seccion, campoArea, spinner, estadoVacio, bloqueError } from '../components/ui.js';
import { pastilla, franja }    from '../components/estadoJardin.js';
import { barraEspacio }        from '../components/barraEspacio.js';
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
        return html`<div class="persona">
            ${crudo(dato('badge', d.nombre))}
            ${crudo(dato('mail', d.email))}
            ${crudo(d.telefono ? dato('phone', d.telefono) : '')}
            ${crudo(wa ? html`<div class="acciones-fila"><a class="btn btn--whatsapp" href="${wa}" target="_blank" rel="noopener noreferrer">
                <span class="material-icons">chat</span><span class="btn__label">WhatsApp</span></a></div>` : '')}</div>`;
    };
    return seccion(jardin.directores.length > 1 ? 'Directores' : 'Director o directora', html`
        ${crudo(jardin.directores.length ? jardin.directores.map(uno).join('') : dato('badge', 'Sin director'))}
        <div class="acciones-fila acciones-fila--envuelve">
            ${crudo(boton('agregar-director', 'person_add', 'Agregar director', 'btn--primary'))}
            ${crudo(boton('editar', 'edit', 'Editar datos', 'btn--outlined'))}
        </div>`);
}

function seccionLogo() {
    const hay = Boolean(jardin.logo);
    return seccion('Logo', html`
        <div class="logo-jardin">
            ${crudo(hay && jardin.logoUrl ? html`<img class="logo-jardin__img" src="${jardin.logoUrl}" alt="Logo de ${jardin.nombre}">`
                : '<span class="logo-jardin__img logo-jardin__img--vacio"><span class="material-icons">image</span></span>')}
            <div>
                <p class="jardin__dato">${hay ? 'Así lo ven la dirección, las profesionales y las familias.'
                                              : 'Sin logo propio: se ve el de AgendaKids.'}</p>
                <div class="acciones-fila acciones-fila--envuelve">
                    <label class="btn btn--outlined"><input type="file" id="logo-archivo" accept="${TIPOS_LOGO.join(',')}" class="solo-lector">
                        <span class="material-icons">upload</span><span class="btn__label">${hay ? 'Cambiar logo' : 'Subir logo'}</span></label>
                    ${crudo(hay ? boton('quitar-logo', 'delete', 'Quitar', 'btn--outlined cuenta__desactivar') : '')}
                </div>
            </div>
        </div>`);
}

const seccionAutorizados = () => seccion('Acudientes de otro jardín', html`
    <p class="jardin__dato">Para una familia que ya usa AgendaKids en otro jardín. Al autorizarla, la dirección puede matricular a su hijo con la misma cuenta.</p>
    <div id="autorizados"></div>
    <div class="acciones-fila">${crudo(boton('autorizar', 'how_to_reg', 'Autorizar acudiente', 'btn--outlined'))}</div>`);

async function pintarAutorizados() {
    const caja = document.getElementById('autorizados');
    if (!caja) return;
    caja.innerHTML = spinner('Cargando…');
    try {
        const lista = await Casos.administrarJardines.autorizados(id);
        caja.innerHTML = lista.map(a => html`
            <div class="persona persona--fila">
                <div>${crudo(dato('person', a.nombre))}<p class="jardin__pie">${textoAutorizado(a)}</p></div>
                ${crudo(a.matriculado ? '' : html`<button class="btn btn--outlined" data-accion="retirar" data-padre="${a.id}" data-nombre="${a.nombre}"><span class="btn__label">Retirar</span></button>`)}
            </div>`).join('');
    } catch (e) { caja.innerHTML = bloqueError(e.message); }
}

async function pintarEspacio() {
    const caja = document.getElementById('espacio-jardin');
    caja.innerHTML = spinner('Midiendo…');
    try {
        const e = await Casos.consultarEspacio.ver();
        const j = e.jardines.find(x => x.id === id);
        caja.innerHTML = j ? html`
            <div class="espacio-total"><b>${tamano(j.total)}</b><span>${j.total ? `el ${porcentaje(j.total, e.plan)} del hosting`.replace('el menos', 'menos') : 'todavía no ha subido archivos'}</span></div>
            ${crudo(j.total ? barraEspacio(PARTES_JARDIN, j, j.total) : '')}
            <p class="jardin__pie">${textoCrecioJardin(j)}. ${textoMedido(e)}</p>`
            : html`<p class="jardin__pie">Este jardín es nuevo: aparecerá en la próxima medición.</p>`;
    } catch (e) { caja.innerHTML = bloqueError(e.message); }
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
            ${crudo(seccion('Espacio que ocupa', '<div id="espacio-jardin"></div>'))}
            ${crudo(seccionLogo())}
            ${crudo(seccionDirectores())}
            ${crudo(seccionAutorizados())}
            ${crudo(seccion('Nota interna', html`
                ${crudo(campoArea({ id: 'nota', etiqueta: 'Sólo la ve soporte', filas: 3, valor: jardin.nota ?? '' }))}
                <div class="acciones-fila">${crudo(boton('nota', 'save', 'Guardar nota', 'btn--outlined'))}</div>`))}`;
    } catch (e) {
        caja.innerHTML = bloqueError(e.message);
        return;
    }
    document.getElementById('logo-archivo').addEventListener('change', cambiarLogo);
    pintarAutorizados();
    pintarEspacio();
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

/** Elegido el archivo: se enseña cómo queda y se guarda sólo si se confirma. */
async function cambiarLogo(ev) {
    const archivo = ev.target.files?.[0];
    ev.target.value = '';                      // para poder elegir el mismo otra vez
    if (!archivo) return;
    const error = validarLogo(archivo);
    if (error) { avisoError(error); return; }
    const url = URL.createObjectURL(archivo);
    try {
        const { valor } = await abrirDialogo({
            titulo: '¿Usar este logo?',
            cuerpo: html`
                <div class="logo-previa">
                    <img class="menu-banner" src="${url}" alt="Logo elegido">
                    <span class="menu-greeting">Bienvenido</span>
                </div>
                <p>Así se verá en el menú. Cambia para todo el jardín la próxima vez que abran AgendaKids.</p>`,
            botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Guardar logo', valor: 'si' }],
        });
        if (valor !== 'si') return;
        await Casos.administrarJardines.ponerLogo(id, archivo);
        avisoExito('Logo guardado.');
        await cargar();
    } catch (e) {
        avisoError(e.message);
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** Buscar por documento, ver de quién es, confirmar y autorizar, todo en el mismo diálogo. */
async function autorizarAcudiente() {
    const promesa = abrirDialogo({
        titulo: 'Autorizar acudiente',
        cuerpo: html`
            <p>Para <b>${jardin.nombre}</b>. Escriba el número de documento que le dio la familia.</p>
            <form class="buscar-documento" id="form-doc">
                <div class="field"><label class="field__label" for="doc">Número de documento</label>
                    <input class="field__input" id="doc" inputmode="text" autocomplete="off" maxlength="30"></div>
                <button class="btn btn--outlined" type="submit">Buscar</button>
            </form>
            <div id="doc-resultado" aria-live="polite"></div>`,
        leer: (el) => ({ documento: el.querySelector('#doc').value, confirmado: el.querySelector('#confirmo')?.checked === true }),
        botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Autorizar', valor: 'si' }],
    });
    const velo = document.querySelector('.velo:last-of-type');
    const doc = velo.querySelector('#doc'), caja = velo.querySelector('#doc-resultado');
    const aceptar = velo.querySelector('[data-boton="1"]');
    let encontrado = null;
    const limpiar = () => { encontrado = null; caja.innerHTML = ''; aceptar.disabled = true; };
    limpiar();
    doc.focus();
    doc.addEventListener('input', limpiar);    // si cambia el número, hay que volver a buscar
    caja.addEventListener('change', (ev) => { if (ev.target.id === 'confirmo') aceptar.disabled = !ev.target.checked; });
    velo.querySelector('#form-doc').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        limpiar();
        const pedido = doc.value;
        caja.innerHTML = spinner('Buscando…');
        try {
            const a = await Casos.administrarJardines.buscarPorDocumento(id, pedido);
            if (doc.value !== pedido) return;
            encontrado = a;
            const motivo = motivoParaNoAutorizar(a, jardin.nombre);
            const [nombres, ...resto] = a.nombre.split(' ');
            caja.innerHTML = html`
                <div class="acudiente-tarjeta${motivo ? '' : ' acudiente-tarjeta--elegido'}">
                    <span class="acudiente-tarjeta__avatar" aria-hidden="true">${inicialesAcudiente({ nombres, apellidos: resto.join(' ') })}</span>
                    <div class="acudiente-tarjeta__datos"><strong>${a.nombre}</strong><span>${textoJardinesDe(a)}</span>
                        ${crudo(a.activo ? '' : '<span class="acudiente-tarjeta__desactivada">Su cuenta está desactivada: reactívela en Usuarios.</span>')}</div>
                </div>
                ${crudo(motivo ? franja({ tono: 'azul', icono: 'info', fuerte: '', texto: motivo }) : html`
                    <label class="casilla"><input type="checkbox" id="confirmo"><span>${CONFIRMACION_FAMILIA}</span></label>
                    ${crudo(franja({ tono: 'naranja', icono: 'visibility', fuerte: '', texto: queVeraLaDireccion(jardin.nombre) }))}`)}`;
        } catch (e) {
            if (doc.value === pedido) caja.innerHTML = franja({ tono: 'roja', icono: 'error_outline', fuerte: '', texto: e.message });
        }
    });
    const { valor, datos } = await promesa;
    if (valor !== 'si' || !encontrado) return null;
    await Casos.administrarJardines.autorizar(id, datos.documento, datos.confirmado);
    return `${encontrado.nombre} quedó autorizado. La dirección ya lo encuentra en "Ya registrado".`;
}

/** Cambios que sólo tocan su sección: no hace falta recargar la ficha entera. */
const accionesAutorizados = {
    autorizar: autorizarAcudiente,
    async retirar(b) {
        const { padre, nombre } = b.dataset;
        const si = await confirmar({
            titulo: `¿Retirar la autorización de ${nombre}?`,
            parrafos: [`La dirección de ${jardin.nombre} ya no lo encontrará al matricular. Su cuenta y su otro jardín no cambian.`],
            aceptar: 'Sí, retirar',
        });
        if (!si) return null;
        await Casos.administrarJardines.retirarAutorizacion(id, Number(padre));
        return 'Autorización retirada.';
    },
};

const acciones = {
    async 'quitar-logo'() {
        const si = await confirmar({
            titulo: `¿Quitar el logo de ${jardin.nombre}?`,
            parrafos: ['Todos en el jardín verán el de AgendaKids. El archivo se borra: para volver a ponerlo hay que subirlo otra vez.'],
            aceptar: 'Sí, quitar', peligro: true,
        });
        if (!si) return null;
        await Casos.administrarJardines.quitarLogo(id);
        return 'Se quitó el logo.';
    },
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
        if (accion === 'agregar-director') { navegar('agregar-director', { jardin: { id, nombre: jardin.nombre } }); return; }
        b.disabled = true;
        try {
            if (accion === 'nota') {
                // Sin recargar: lo demás no cambia.
                await Casos.administrarJardines.guardarNota(id, document.getElementById('nota').value);
                avisoExito('Nota guardada.');
            } else if (accionesAutorizados[accion]) {
                const hecho = await accionesAutorizados[accion](b);
                if (hecho) { avisoExito(hecho); await pintarAutorizados(); }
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
