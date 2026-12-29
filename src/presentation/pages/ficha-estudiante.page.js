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
 *
 * Grupos (2026-12-11): un niño puede estar en varios grupos. La sección
 * "Grupos" los muestra con una ✕ para quitarlo de cada uno (con confirmación;
 * nunca del único) y "Agregar a un grupo" abre un diálogo con casillas.
 *
 * Foto de perfil (2026-12-11): arriba, grande; "Agregar foto" / "Cambiar foto"
 * ofrece tomar o subir una (cámara o archivo) o elegir una de su galería
 * (pantalla elegir-foto-perfil), y "Quitar foto" vuelve a las iniciales.
 *
 * Retirar del jardín (2026-12-29): al final, en rojo y con confirmación. No
 * borra nada; el niño pasa a "Niños retirados", en el Directorio.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { textoGruposDe, tituloGrupos, confirmacionQuitar, avisoUltimoGrupo, puedeQuitarse,
         estaEnGrupo } from '../../domain/entities/GruposDelNino.js';
import { tituloOpciones, textoOpcionGaleria, tituloConfirmar, TEXTO_CONFIRMAR, confirmacionQuitarFoto,
         problemaConArchivo } from '../../domain/entities/FotoPerfil.js';
import { MOTIVOS_RETIRO, MAX_MOTIVO, confirmacionRetirar, motivoElegido } from '../../domain/entities/Retiro.js';
import { avatarNino }          from '../components/avatarNino.js';
import { textoEdad, textoNacimiento, textoDocumento, textoGenero, sinDato, tituloAcudientes,
         enlaceLlamar, enlaceWhatsapp, textoIngreso, puedeRecibirMensaje, borradorParaAcudiente,
         TEXTO_SIN_ACUDIENTES } from '../../domain/entities/Directorio.js';
import { html, crudo }         from '../components/html.js';
import { topBar, filaInfo, spinner, bloqueError } from '../components/ui.js';
import { hoyIso }              from '../components/formato.js';
import { abrirDialogo, confirmar, informar } from '../components/dialogo.js';
import { aviso, avisoExito, avisoError } from '../components/avisos.js';

let estudiante = null;     // el de la lista (se relee al entrar)
let grupo = null;          // { id, nombre } — el grupo desde el que se abrió
let susGrupos = null;      // [{id, nombre}] o null si no se pudieron leer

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

function seccionGrupos() {
    if (!susGrupos) return '';
    return html`
        <h3 class="seccion-titulo"><span class="material-icons">groups</span>${tituloGrupos(susGrupos.length)}</h3>
        <section class="card">
            <div class="card__body">
                <div class="grupos-nino">
                    ${crudo(susGrupos.length ? susGrupos.map(g => html`
                        <span class="chip-grupo">${g.nombre}<button class="chip-grupo__quitar" data-quitar-grupo="${g.id}"
                              title="Quitar de ${g.nombre}" aria-label="Quitar de ${g.nombre}"><span class="material-icons">close</span></button></span>`).join('')
                        : html`<span class="evento-vacio">${textoGruposDe([])}</span>`)}
                </div>
                <button class="btn btn--outlined grupos-nino__agregar" id="btn-agregar-grupo">
                    <span class="material-icons">add</span><span class="btn__label">Agregar a un grupo</span>
                </button>
            </div>
        </section>`;
}

function pintar(cont, e, acudientes) {
    const hoy = hoyIso();
    cont.innerHTML = html`
        <section class="card">
            <div class="ficha-cab ficha-cab--foto">
                ${crudo(avatarNino(e, 'nino__avatar--perfil'))}
                <div>
                    <h2 class="ficha-cab__nombre">${e.nombres} ${e.apellidos}</h2>
                    ${crudo(susGrupos ? (textoEdad(e.fechaNacimiento, hoy) ? html`<p class="ficha-cab__grupo">${textoEdad(e.fechaNacimiento, hoy)}</p>` : '')
                                      : (grupo ? html`<p class="ficha-cab__grupo">Grupo ${grupo.nombre}</p>` : ''))}
                </div>
                <div class="foto-acciones">
                    ${crudo(e.fotoPerfil ? html`
                        <button class="btn btn--outlined" id="btn-foto"><span class="material-icons">photo_camera</span><span class="btn__label">Cambiar foto</span></button>
                        <button class="btn btn--text" id="btn-quitar-foto"><span class="material-icons">delete_outline</span><span class="btn__label">Quitar foto</span></button>`
                    : html`<button class="btn btn--primary" id="btn-foto"><span class="material-icons">add_a_photo</span><span class="btn__label">Agregar foto</span></button>`)}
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
        ${crudo(seccionGrupos())}
        <h3 class="seccion-titulo"><span class="material-icons">family_restroom</span>${tituloAcudientes(acudientes.length)}</h3>
        ${crudo(acudientes.length ? acudientes.map(a => tarjetaAcudiente(a, hoy)).join('')
                                  : html`<p class="evento-vacio">${TEXTO_SIN_ACUDIENTES}</p>`)}
        <button class="btn btn--outlined btn--block" id="btn-editar-nino">
            <span class="material-icons">edit</span><span class="btn__label">Editar datos del niño</span>
        </button>
        <button class="btn btn--outlined btn--block btn-retirar" id="btn-retirar">
            <span class="material-icons">person_off</span><span class="btn__label">Retirar del jardín</span>
        </button>`;
}

export async function init() {
    if (!estudiante) return;
    const cont = document.getElementById('ficha');
    let e = estudiante;
    let acudientes;
    try {
        // Se releen los datos del niño (pudieron corregirse en Actualizar Datos).
        const [delGrupo, acs, grs] = await Promise.all([
            grupo ? Casos.consultarDirectorio.ninosDelGrupo(grupo.id) : Promise.resolve([]),
            Casos.consultarDirectorio.acudientesDe(estudiante.id),
            // Si no se pueden leer sus grupos, la ficha sale igual, sin esa sección.
            Casos.gestionarGruposDelNino.gruposDe(estudiante.id).catch(() => null),
        ]);
        susGrupos = grs;
        e = delGrupo.find(x => String(x.id) === String(estudiante.id)) ?? estudiante;
        estudiante = e;
        acudientes = acs;
    } catch (err) {
        cont.innerHTML = bloqueError(err.message);
        return;
    }
    pintar(cont, e, acudientes);

    const repintarGrupos = async () => {
        susGrupos = await Casos.gestionarGruposDelNino.gruposDe(e.id).catch(() => susGrupos);
        pintar(cont, e, acudientes);
    };

    const ponerFoto = (url) => { e.fotoPerfil = url; estudiante = e; pintar(cont, e, acudientes); };

    /** "Agregar foto" / "Cambiar foto": de dónde sale. */
    const elegirFoto = async () => {
        let pagina = null;
        try { pagina = await Casos.gestionarFotoPerfil.fotosDeGaleria(e.id); } catch { /* sin galería: sólo subir */ }
        const cuantas = pagina?.fotos?.length ?? 0;
        const { valor, datos } = await abrirDialogo({
            titulo: tituloOpciones(e),
            cuerpo: html`
                <label class="opcion">
                    <input type="file" accept="image/*" data-valor="archivo" hidden />
                    <span class="material-icons">photo_camera</span>
                    <span><b>Tomar o subir una foto</b><small>Con la cámara del celular o un archivo del computador</small></span>
                </label>
                <button class="opcion" data-valor="galeria"${crudo(cuantas ? '' : ' disabled')}>
                    <span class="material-icons">photo_library</span>
                    <span><b>Elegir de sus fotos</b><small>${textoOpcionGaleria(e, cuantas, pagina?.hayMas)}</small></span>
                </button>`,
            botones: [{ texto: 'Cancelar', valor: null }],
            leer: (el) => el.querySelector('input[type=file]')?.files?.[0] ?? null,
        });
        if (valor === 'galeria') { navegar('elegir-foto-perfil', { estudiante: e }); return; }
        if (valor !== 'archivo' || !datos) return;
        const problema = problemaConArchivo(datos);
        if (problema) { avisoError(problema); return; }
        const previa = URL.createObjectURL(datos);
        const { valor: si } = await abrirDialogo({
            titulo: tituloConfirmar(e),
            cuerpo: html`<div class="previa-foto"><img src="${previa}" alt="" /></div><p>${TEXTO_CONFIRMAR}</p>`,
            botones: [{ texto: 'Elegir otra', valor: null }, { texto: 'Sí, usar', valor: 'si' }],
        });
        if (si !== 'si') { URL.revokeObjectURL(previa); return; }
        aviso('Subiendo la foto…');
        try {
            ponerFoto(await Casos.gestionarFotoPerfil.subir(e.id, datos));
            avisoExito(`Foto de ${e.nombres} guardada.`);
        } catch (err) { avisoError(err.message); }
        URL.revokeObjectURL(previa);
    };

    const retirar = async () => {
        const t = confirmacionRetirar(e);
        const dialogo = abrirDialogo({
            titulo: t.titulo,
            cuerpo: html`
                <ul class="retiro-puntos">${crudo(t.puntos.map(p => html`
                    <li><span class="material-icons">${p.icono}</span><span>${crudo(p.fuerte ? html`<b>${p.fuerte}</b> ` : '')}${p.texto}</span></li>`).join(''))}</ul>
                <div class="field"><label class="field__label" for="retiro-motivo">Motivo (opcional)</label>
                    <select class="field__input field__select" id="retiro-motivo">
                        <option value="">Sin indicar</option>
                        ${crudo(MOTIVOS_RETIRO.map(m => html`<option value="${m}">${m}</option>`).join(''))}
                    </select></div>
                <div class="field" id="retiro-otro" hidden><label class="field__label" for="retiro-texto">¿Cuál?</label>
                    <input class="field__input" id="retiro-texto" maxlength="${MAX_MOTIVO}" autocomplete="off" /></div>`,
            botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Sí, retirar', valor: 'si', clase: 'btn--peligro' }],
            leer: (el) => motivoElegido(el.querySelector('#retiro-motivo').value, el.querySelector('#retiro-texto').value),
        });
        const lista = document.getElementById('retiro-motivo');
        lista.addEventListener('change', () => { document.getElementById('retiro-otro').hidden = lista.value !== 'Otro'; });
        const { valor, datos } = await dialogo;
        if (valor !== 'si') return;
        const btn = document.getElementById('btn-retirar');
        if (btn) btn.disabled = true;
        try {
            await Casos.retirarNino.retirar(e.id, datos);
            avisoExito(`${e.nombres} ya no está en el jardín. Puede reintegrarlo desde Niños retirados.`);
            navegar('directorio');
        } catch (err) {
            avisoError(err.message);
            if (btn) btn.disabled = false;
        }
    };

    cont.addEventListener('click', async (ev) => {
        if (ev.target.closest('#btn-retirar')) { await retirar(); return; }
        if (ev.target.closest('#btn-foto')) { await elegirFoto(); return; }
        if (ev.target.closest('#btn-quitar-foto')) {
            if (!await confirmar({ ...confirmacionQuitarFoto(e), aceptar: 'Sí, quitar', peligro: true })) return;
            try {
                ponerFoto(await Casos.gestionarFotoPerfil.quitar(e.id));
                avisoExito(`Se quitó la foto de ${e.nombres}.`);
            } catch (err) { avisoError(err.message); }
            return;
        }
        const q = ev.target.closest('[data-quitar-grupo]');
        if (q) {
            const g = susGrupos.find(x => String(x.id) === q.dataset.quitarGrupo);
            if (!g) return;
            if (!puedeQuitarse(susGrupos)) { await informar(avisoUltimoGrupo(e, g)); return; }
            if (!await confirmar({ ...confirmacionQuitar(e, g, susGrupos), aceptar: 'Sí, quitar', peligro: true })) return;
            try {
                await Casos.gestionarGruposDelNino.quitarDeGrupo(e, g, susGrupos);
                avisoExito(`${e.nombres} ya no está en ${g.nombre}.`);
            } catch (err) {
                if (err.status === 409) await informar(avisoUltimoGrupo(e, g));
                else avisoError(err.message);
            }
            await repintarGrupos();
            return;
        }
        if (ev.target.closest('#btn-agregar-grupo')) {
            let todos;
            try {
                todos = await Casos.obtenerGruposDelUsuario.ejecutar(Casos.obtenerSesion.ejecutar());
            } catch (err) { avisoError(err.message); return; }
            const libres = todos.filter(g => !estaEnGrupo(susGrupos, g.id));
            if (!libres.length) {
                await informar({ titulo: 'No hay más grupos', parrafos: [`${e.nombres} ya está en todos los grupos del jardín. Puede crear uno nuevo en Crear Grupo.`] });
                return;
            }
            const casillas = todos.map(g => {
                const ya = estaEnGrupo(susGrupos, g.id);
                return html`
                    <label class="check-nino${crudo(ya ? ' check-nino--ya' : '')}">
                        <input type="checkbox" value="${g.id}"${crudo(ya ? ' checked disabled' : '')} />
                        <span class="nino__datos"><span class="nino__nombre">${g.nombreGrupo}</span>
                        ${crudo(ya ? '<span class="nino__sub">Ya está en este grupo</span>' : '')}</span>
                    </label>`;
            }).join('');
            const { valor, datos } = await abrirDialogo({
                titulo: `Agregar a ${e.nombres} a un grupo`,
                parrafos: ['Marque uno o varios grupos.'],
                cuerpo: `<div class="dialogo__lista">${casillas}</div>`,
                botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Agregar', valor: 'si' }],
                leer: (el) => [...el.querySelectorAll('input[type=checkbox]:checked:not(:disabled)')].map(c => Number(c.value)),
            });
            if (valor !== 'si') return;
            if (!datos.length) { avisoError('No marcó ningún grupo.'); return; }
            try {
                await Casos.gestionarGruposDelNino.agregarAGrupos(e.id, datos);
                const nombres = todos.filter(g => datos.includes(Number(g.id))).map(g => g.nombreGrupo);
                avisoExito(`${e.nombres} ahora también está en ${nombres.join(', ')}.`);
            } catch (err) { avisoError(err.message); }
            await repintarGrupos();
            return;
        }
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
