/**
 * ficha-retirado.page.js — La ficha de un niño retirado (2026-12-29).
 *
 * Cuándo salió, por qué y quién lo retiró; cuánto historial tiene guardado (en
 * cantidades) y sus acudientes, con Llamar y WhatsApp. "Mensaje" no sale: la
 * familia ya no entra a leerlo. "Reintegrar" pregunta a qué grupo vuelve.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { textoEdad, textoNacimiento, textoDocumento, textoGenero, sinDato, tituloAcudientes,
         enlaceLlamar, enlaceWhatsapp } from '../../domain/entities/Directorio.js';
import { textoRetiradoEl, detalleDelRetiro, lineasDelHistorial, textoReintegrar,
         TEXTO_HISTORIAL_GUARDADO } from '../../domain/entities/Retiro.js';
import { avatarNino }          from '../components/avatarNino.js';
import { html, crudo }         from '../components/html.js';
import { topBar, filaInfo, spinner, bloqueError } from '../components/ui.js';
import { hoyIso }              from '../components/formato.js';
import { abrirDialogo }        from '../components/dialogo.js';
import { avisoExito, avisoError } from '../components/avisos.js';

let estudianteId = null;

export function render() {
    if (EstadoRuta.estudianteId) estudianteId = EstadoRuta.estudianteId;
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Ficha del niño', volverA: 'ninos-retirados' }))}
            <div class="page-content" id="ficha-ret">${crudo(estudianteId ? spinner('Cargando la ficha…')
                : bloqueError('No se encontró el niño. Vuelva a la lista.'))}</div>
        </div>`;
}

function tarjetaAcudiente(a) {
    const llamar = enlaceLlamar(a.telefono), wa = enlaceWhatsapp(a.telefono);
    return html`
        <section class="card acudiente"><div class="card__body">
            <div class="acudiente__cab"><h3 class="acudiente__nombre">${a.nombreCompleto}</h3>
                ${crudo(a.esPrincipal ? '<span class="chip-principal"><span class="material-icons">star</span>Contacto principal</span>' : '')}</div>
            <p class="acudiente__parentesco">${a.parentesco || 'Acudiente'}</p>
            ${crudo(filaInfo('Teléfono:', sinDato(a.telefono)))}
            ${crudo(filaInfo('Correo:', sinDato(a.email)))}
            <div class="contacto">
                ${crudo(llamar ? html`<a class="btn btn--outlined" href="${llamar}"><span class="material-icons">call</span><span class="btn__label">Llamar</span></a>` : '')}
                ${crudo(wa ? html`<a class="btn btn--whatsapp" href="${wa}" target="_blank" rel="noopener noreferrer"><span class="material-icons">chat</span><span class="btn__label">WhatsApp</span></a>` : '')}
            </div>
        </div></section>`;
}

export async function init() {
    if (!estudianteId) return;
    const cont = document.getElementById('ficha-ret');
    let ficha;
    try {
        ficha = await Casos.retirarNino.ficha(estudianteId);
    } catch (e) {
        cont.innerHTML = bloqueError(e.message);
        return;
    }
    const { nino, historial, acudientes } = ficha;
    const hoy = hoyIso();
    cont.innerHTML = html`
        <div class="franja franja--naranja"><span class="material-icons">person_off</span><span><b>${textoRetiradoEl(nino)}</b>
            ${crudo(detalleDelRetiro(nino).map(l => html`<br>${l}`).join(''))}</span></div>
        <button class="btn btn--primary btn--block" id="btn-reintegrar">
            <span class="material-icons">person_add</span><span class="btn__label">Reintegrar al jardín</span>
        </button>
        <section class="card">
            <div class="ficha-cab ficha-cab--foto">
                ${crudo(avatarNino(nino, 'nino__avatar--perfil'))}
                <div><h2 class="ficha-cab__nombre">${nino.nombres} ${nino.apellidos}</h2>
                    <p class="ficha-cab__grupo">${textoEdad(nino.fechaNacimiento, hoy)}</p></div>
            </div>
            <div class="card__body ficha-datos">
                ${crudo(filaInfo('Documento:', textoDocumento(nino.tipoDocumento, nino.documento)))}
                ${crudo(filaInfo('Nacimiento:', textoNacimiento(nino.fechaNacimiento, hoy)))}
                ${crudo(filaInfo('Género:', textoGenero(nino.genero)))}
            </div>
        </section>
        <h3 class="seccion-titulo"><span class="material-icons">history</span>Su historial guardado</h3>
        <section class="card"><div class="card__body">
            ${crudo(lineasDelHistorial(historial).map(l => html`
                <div class="historial-linea"><span class="material-icons">${l.icono}</span><b>${l.titulo}</b><span>${l.texto}</span></div>`).join(''))}
            <p class="field__ayuda">${TEXTO_HISTORIAL_GUARDADO}</p>
        </div></section>
        ${crudo(acudientes.length ? html`
            <h3 class="seccion-titulo"><span class="material-icons">family_restroom</span>${tituloAcudientes(acudientes.length)}</h3>
            ${crudo(acudientes.map(tarjetaAcudiente).join(''))}` : '')}`;

    const btn = document.getElementById('btn-reintegrar');
    btn.addEventListener('click', async () => {
        btn.disabled = true;
        try {
            const grupos = await Casos.obtenerGruposDelUsuario.ejecutar(Casos.obtenerSesion.ejecutar());
            const { valor, datos } = await abrirDialogo({
                ...textoReintegrar(nino),
                cuerpo: html`
                    <div class="field"><label class="field__label" for="ret-grupo">¿A qué grupo entra?</label>
                        <select class="field__input field__select" id="ret-grupo">
                            <option value="">Seleccione un grupo…</option>
                            ${crudo(grupos.map(g => html`<option value="${g.id}">${g.nombreGrupo}</option>`).join(''))}
                        </select></div>`,
                botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Reintegrar', valor: 'si' }],
                leer: (el) => el.querySelector('#ret-grupo').value,
            });
            if (valor !== 'si') return;
            await Casos.retirarNino.reintegrar(nino.id, datos);
            const g = grupos.find(x => String(x.id) === String(datos));
            avisoExito(`${nino.nombres} volvió al jardín, en ${g?.nombreGrupo ?? 'su grupo'}.`);
            navegar('ficha-estudiante', { estudiante: { id: nino.id, nombres: nino.nombres, apellidos: nino.apellidos },
                                          grupo: g ? { id: g.id, nombre: g.nombreGrupo } : null });
        } catch (e) {
            avisoError(e.message);
        } finally {
            btn.disabled = false;
        }
    });
}
