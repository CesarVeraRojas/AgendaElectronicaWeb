/**
 * ficha-estudiante.page.js — La ficha de un niño en el directorio (2026-12-11).
 *
 * Datos del niño y de cada acudiente (el contacto principal primero), con
 * botones para llamar, escribir por WhatsApp (sólo celulares) o mandar un
 * mensaje por la app (Nuevo Mensaje con el acudiente ya puesto), si
 * ya inició sesión en la app, y "Editar datos" hacia Actualizar Datos. Sólo
 * lectura: no cambia nada por sí misma.
 *
 * Al volver de Actualizar Datos se relee todo, para mostrar lo corregido.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { iniciales, colorDeNino, textoNacimiento, textoDocumento, textoGenero, sinDato, tituloAcudientes,
         enlaceLlamar, enlaceWhatsapp, textoIngreso, puedeRecibirMensaje, borradorParaAcudiente,
         TEXTO_SIN_ACUDIENTES } from '../../domain/entities/Directorio.js';
import { html, crudo }         from '../components/html.js';
import { topBar, filaInfo, spinner, bloqueError } from '../components/ui.js';
import { hoyIso }              from '../components/formato.js';

let estudiante = null;     // el de la lista (se relee al entrar)
let grupo = null;          // { id, nombre }

export function render() {
    if (EstadoRuta.estudiante) { estudiante = EstadoRuta.estudiante; grupo = EstadoRuta.grupo ?? null; }
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Ficha del niño', volverA: 'directorio' }))}
            <div class="page-content" id="ficha">${crudo(estudiante ? spinner('Cargando la ficha…')
                : bloqueError('No se encontró el niño. Vuelva al directorio.'))}</div>
        </div>`;
}

/**
 * Dirección y teléfono del NIÑO ya no se piden al matricular (2026-12-11):
 * sólo se muestran si el niño los tiene guardados de antes.
 */
const siHay = (etiqueta, valor) => String(valor ?? '').trim() ? filaInfo(etiqueta, String(valor).trim()) : '';

/** Un botón de contacto que es un enlace; si no hay enlace, no se pinta. */
const botonEnlace = (href, icono, texto, clase, externo = false) => href ? html`
    <a class="btn ${clase}" href="${href}"${crudo(externo ? ' target="_blank" rel="noopener noreferrer"' : '')}>
        <span class="material-icons">${icono}</span><span class="btn__label">${texto}</span>
    </a>` : '';

function tarjetaAcudiente(a, hoy) {
    const ingreso = textoIngreso(a.ultimoIngreso, hoy, a.activo);
    const botones = [
        botonEnlace(enlaceLlamar(a.telefono), 'call', 'Llamar', 'btn--outlined'),
        botonEnlace(enlaceWhatsapp(a.telefono), 'chat', 'WhatsApp', 'btn--whatsapp', true),
    ].join('') + (puedeRecibirMensaje(a) ? html`
        <button class="btn btn--outlined" data-mensaje-acudiente="${a.id}">
            <span class="material-icons">mail</span><span class="btn__label">Mensaje</span>
        </button>` : '');
    return html`
        <section class="card acudiente">
            <div class="card__body">
                <div class="acudiente__cab">
                    <h3 class="acudiente__nombre">${a.nombreCompleto}</h3>
                    ${crudo(a.esPrincipal ? '<span class="chip-principal"><span class="material-icons">star</span>Contacto principal</span>' : '')}
                </div>
                <p class="acudiente__parentesco">${a.parentesco || 'Acudiente'}</p>
                <p class="ingreso ${ingreso.entro ? 'ingreso--si' : 'ingreso--no'}">
                    <span class="material-icons">${ingreso.entro ? 'check_circle' : 'schedule'}</span>${ingreso.texto}
                </p>
                ${crudo(filaInfo('Documento:', textoDocumento(a.tipoDocumento, a.documento)))}
                ${crudo(filaInfo('Teléfono:', sinDato(a.telefono)))}
                ${crudo(filaInfo('Correo:', sinDato(a.email)))}
                ${crudo(filaInfo('Dirección:', sinDato(a.direccion)))}
                ${crudo(botones ? `<div class="contacto">${botones}</div>` : '')}
                <button class="btn btn--text acudiente__editar" data-editar-acudiente="${a.id}">
                    <span class="material-icons">edit</span><span class="btn__label">Editar datos de ${a.nombres}</span>
                </button>
            </div>
        </section>`;
}

function pintar(cont, e, acudientes) {
    const hoy = hoyIso();
    cont.innerHTML = html`
        <section class="card">
            <div class="ficha-cab">
                <span class="nino__avatar nino__avatar--grande" style="background:${colorDeNino(e.id)}">${iniciales(e)}</span>
                <div>
                    <h2 class="ficha-cab__nombre">${e.nombres} ${e.apellidos}</h2>
                    ${crudo(grupo ? html`<p class="ficha-cab__grupo">Grupo ${grupo.nombre}</p>` : '')}
                </div>
            </div>
            <div class="card__body ficha-datos">
                ${crudo(filaInfo('Documento:', textoDocumento(e.tipoDocumento, e.documento)))}
                ${crudo(filaInfo('Nacimiento:', textoNacimiento(e.fechaNacimiento, hoy)))}
                ${crudo(filaInfo('Género:', textoGenero(e.genero)))}
                ${crudo(siHay('Dirección:', e.direccion))}
                ${crudo(siHay('Teléfono:', e.telefono))}
            </div>
        </section>
        <h3 class="seccion-titulo"><span class="material-icons">family_restroom</span>${tituloAcudientes(acudientes.length)}</h3>
        ${crudo(acudientes.length ? acudientes.map(a => tarjetaAcudiente(a, hoy)).join('')
                                  : html`<p class="evento-vacio">${TEXTO_SIN_ACUDIENTES}</p>`)}
        <button class="btn btn--outlined btn--block" id="btn-editar-nino">
            <span class="material-icons">edit</span><span class="btn__label">Editar datos del niño</span>
        </button>`;
}

export async function init() {
    if (!estudiante) return;
    const cont = document.getElementById('ficha');
    let e = estudiante;
    let acudientes;
    try {
        // Se releen los datos del niño (pudieron corregirse en Actualizar Datos).
        const [delGrupo, acs] = await Promise.all([
            grupo ? Casos.consultarDirectorio.ninosDelGrupo(grupo.id) : Promise.resolve([]),
            Casos.consultarDirectorio.acudientesDe(estudiante.id),
        ]);
        e = delGrupo.find(x => String(x.id) === String(estudiante.id)) ?? estudiante;
        estudiante = e;
        acudientes = acs;
    } catch (err) {
        cont.innerHTML = bloqueError(err.message);
        return;
    }
    pintar(cont, e, acudientes);

    cont.addEventListener('click', (ev) => {
        if (ev.target.closest('#btn-editar-nino')) {
            navegar('actualizar-datos', { editar: { tipo: 'estudiante', id: e.id }, volverA: 'ficha-estudiante' });
            return;
        }
        const m = ev.target.closest('[data-mensaje-acudiente]');
        if (m) {
            const a = acudientes.find(x => String(x.id) === m.dataset.mensajeAcudiente);
            if (a) navegar('compose-mensaje', { borrador: borradorParaAcudiente(a), volverA: 'ficha-estudiante' });
            return;
        }
        const b = ev.target.closest('[data-editar-acudiente]');
        if (b) navegar('actualizar-datos', { editar: { tipo: 'acudiente', id: Number(b.dataset.editarAcudiente) }, volverA: 'ficha-estudiante' });
    });
}
