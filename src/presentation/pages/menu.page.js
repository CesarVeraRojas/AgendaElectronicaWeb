/**
 * menu.page.js — Menú principal.
 * Espejo de: MenuScreen.kt + MenuViewModel.kt
 *
 * Las opciones NO se deciden aquí: las calcula el caso de uso
 * ObtenerMenuPorRol, que replica la lógica de roles de MenuScreen.kt.
 */
import { Casos }           from '../../core/container.js';
import { Rol }             from '../../domain/entities/Sesion.js';
import { navegar }         from '../router/index.js';
import { html, esc, crudo }from '../components/html.js';
import { topBar }          from '../components/ui.js';
import { avisoError }      from '../components/avisos.js';
import { textoContador, TipoNovedad } from '../../domain/entities/Novedad.js';
import { textoAsistenciaHoy } from '../../domain/entities/ResumenColegio.js';
import { LOGO_AGENDAKIDS } from '../../domain/usecases/ObtenerLogoDelColegio.js';
import { comoSeVe }        from '../../domain/entities/AvisoGeneral.js';
import { avisoDePocoEspacio } from '../../domain/entities/Espacio.js';
import { franjaAviso }     from '../components/avisoGeneral.js';
import { franja }          from '../components/estadoJardin.js';
import { proximoEvento, textoFechaEvento, colorDeEvento } from '../../domain/entities/Evento.js';
import {
    novedadesPendientes, suscribir, marcarVistas, olvidarNovedades, consultarAhora,
    avisosDisponibles, permisoAvisos, pedirPermisoAvisos,
} from '../novedades/sondeo.js';

let sesion = null;
let dejarDeEscuchar = null;

/** El router lo llama al salir de la pantalla: aquí se suelta la suscripción. */
export function destruir() {
    dejarDeEscuchar?.();
    dejarDeEscuchar = null;
}

export function render() {
    sesion = Casos.obtenerSesion.ejecutar();
    const opciones = Casos.obtenerMenuPorRol.ejecutar(sesion);

    const tarjetas = opciones.map(op => `
        <button class="menu-card menu-card--${esc(op.color)}" data-ruta="${esc(op.ruta)}">
            <span class="material-icons menu-card__icon">${esc(op.icono)}</span>
            <span class="menu-card__label">${esc(op.texto)}</span>
        </button>`).join('');

    const pie = Casos.obtenerMenuPorRol.debeMostrarPieColegio(sesion)
        ? '<footer class="menu-footer" id="menu-footer"></footer>'
        : '';

    return html`
        <div class="page">
            ${crudo(topBar({
                titulo: 'Menú Principal',
                acciones: [{ id: 'btn-logout', icono: 'logout', titulo: 'Cerrar sesión' }],
            }))}
            <div class="page-content menu-content">
                <img class="menu-banner" id="menu-logo" src="${Casos.obtenerLogoDelColegio.inmediato(sesion)}" alt="" />
                <h2 class="menu-greeting">Bienvenido, ${sesion?.nombres ?? ''}</h2>
                <div id="menu-avisos"></div>
                <div id="menu-novedades"></div>
                <div id="menu-proximo"></div>
                <div id="menu-portada"></div>
                <div class="menu-grid">${crudo(tarjetas)}</div>
                <button class="btn btn--text" id="btn-clave"><span class="material-icons">key</span><span class="btn__label">Cambiar mi contraseña</span></button>
                ${crudo(pie)}
            </div>
        </div>`;
}

/**
 * Portada del director: las cifras del colegio de un vistazo (BL-58).
 *
 * Va en el menú y no en una pantalla propia porque son cifras, no una
 * herramienta: si hay que navegar para verlas, no se ven.
 */
function pintarPortada(resumen) {
    const zona = document.getElementById('menu-portada');
    if (!zona) return;

    const a = resumen.asistenciaHoy;

    zona.innerHTML = html`
        <section class="card portada">
            <div class="portada__cifras">
                <div class="portada__cifra">
                    <span class="portada__num">${resumen.estudiantes}</span>
                    <span class="portada__label">Alumnos</span>
                </div>
                <div class="portada__cifra">
                    <span class="portada__num">${resumen.grupos}</span>
                    <span class="portada__label">Grupos</span>
                </div>
                <div class="portada__cifra">
                    <span class="portada__num">${resumen.profesionales}</span>
                    <span class="portada__label">Profesionales</span>
                </div>
                <div class="portada__cifra">
                    <span class="portada__num">${resumen.acudientes}</span>
                    <span class="portada__label">Acudientes</span>
                </div>
            </div>

            <p class="portada__hoy ${crudo(a.sinEmpezar || a.aMedias ? 'portada__hoy--aviso' : '')}">
                ${textoAsistenciaHoy(a, resumen.estudiantes)}
            </p>

            ${crudo(a.registros > 0
                ? html`<p class="portada__detalle">
                        Hoy: ${a.asistio} asistió · ${a.tarde} tarde · ${a.ausente} ausente
                       </p>`
                : '')}
        </section>`;
}

/**
 * El logo del jardín (BL-75), en lugar del de AgendaKids, si soporte lo subió.
 * Si la imagen no carga, vuelve el de AgendaKids: un logo roto no puede quedar
 * en la portada.
 */
async function cargarLogo() {
    const img = document.getElementById('menu-logo');
    if (!img) return;
    img.onerror = () => {
        img.onerror = null;
        img.src = LOGO_AGENDAKIDS;
    };
    const url = await Casos.obtenerLogoDelColegio.ejecutar(sesion);
    if (img.isConnected && img.getAttribute('src') !== url) img.src = url;
}

/**
 * El próximo evento del calendario (BL-76), como una tarjeta que lleva al
 * calendario. Si no hay o falla, no se pinta nada: es un atajo, no el menú.
 */
async function cargarProximoEvento() {
    const zona = document.getElementById('menu-proximo');
    if (!zona) return;
    try {
        const cal = await Casos.administrarEventos.listar();
        const ev = proximoEvento(cal.eventos, cal.hoy);
        if (!ev || !zona.isConnected) return;
        zona.innerHTML = html`
            <button class="menu-proximo" style="--color-evento: ${colorDeEvento(ev.color)}" id="btn-proximo">
                <span class="material-icons">event</span>
                <span class="menu-proximo__texto">
                    <em>Próximo evento</em>
                    <strong>${ev.titulo}</strong>
                    <span>${textoFechaEvento(ev, cal.hoy)}</span>
                </span>
            </button>`;
        document.getElementById('btn-proximo').addEventListener('click', () => navegar('evento', { evento: ev, calendario: cal }));
    } catch (e) {
        // Silencio a propósito, como la portada.
    }
}

/**
 * Los avisos de soporte (2026-12-29), arriba del todo. Si fallan no se pinta
 * nada: son un anuncio, no el menú.
 */
async function cargarAvisos() {
    const zona = document.getElementById('menu-avisos');
    if (!zona) return;
    try {
        const { ahora, avisos } = await Casos.verAvisosDelMenu.ejecutar();
        if (!zona.isConnected) return;
        zona.innerHTML = avisos.map(a => franjaAviso(comoSeVe(a, ahora), { id: a.id })).join('');
        zona.onclick = (ev) => {
            const caja = ev.target.closest('[data-entendido]')?.closest('[data-aviso]');
            if (!caja) return;
            Casos.verAvisosDelMenu.cerrar(avisos.find(a => String(a.id) === caja.dataset.aviso));
            caja.remove();
        };
    } catch (e) {
        // Silencio a propósito, como el próximo evento.
    }
}

/** A soporte: el hosting se está llenando. Mide solo, como mucho una vez al día. */
async function cargarEspacio() {
    const zona = document.getElementById('menu-avisos');
    try {
        const aviso = avisoDePocoEspacio(await Casos.consultarEspacio.ver());
        if (aviso && zona?.isConnected) zona.innerHTML = `<div class="menu-espacio">${franja(aviso)}</div>`;
    } catch (e) {
        // Silencio: en la pantalla Espacio se ve qué pasa.
    }
}

/** Tarjeta de novedades: lo que ha pasado y aún no se ha mirado. */
function pintarNovedades(todas) {
    // Los avisos de soporte ya se ven en su franja: aquí saldrían dos veces.
    const novedades = todas.filter(n => n.tipo !== TipoNovedad.AVISO);
    const zona = document.getElementById('menu-novedades');
    if (!zona) return;

    const puedePedirPermiso = avisosDisponibles() && permisoAvisos() === 'default';

    if (!novedades.length) {
        // Sin novedades sólo tiene sentido ofrecer que se activen los avisos.
        zona.innerHTML = puedePedirPermiso
            ? html`<section class="novedades novedades--oferta">
                       <span class="material-icons">notifications_none</span>
                       <p class="novedades__texto">Activa los avisos para enterarte sin entrar a mirar.</p>
                       <button class="btn btn--outlined" id="btn-permiso-avisos">Activar</button>
                   </section>`
            : '';
        enlazarNovedades();
        return;
    }

    const filas = novedades.slice(0, 5).map(n => html`
        <button class="novedades__fila" data-ruta="${n.rutaDestino()}">
            <span class="material-icons">${n.icono()}</span>
            <span class="novedades__fila-texto">
                <strong>${n.titulo}</strong>
                <em>${n.texto}</em>
            </span>
        </button>`).join('');

    const resto = novedades.length > 5
        ? `<p class="novedades__resto">y ${novedades.length - 5} más</p>`
        : '';

    zona.innerHTML = html`
        <section class="novedades">
            <header class="novedades__cab">
                <span class="material-icons">notifications_active</span>
                <p class="novedades__texto">${textoContador(novedades.length)}</p>
                <button class="btn btn--text" id="btn-vistas">Marcar como vistas</button>
            </header>
            ${crudo(filas)}
            ${crudo(resto)}
            ${crudo(puedePedirPermiso
                ? '<button class="btn btn--outlined btn--block" id="btn-permiso-avisos">Avisarme aunque no esté mirando</button>'
                : '')}
        </section>`;

    enlazarNovedades();
}

function enlazarNovedades() {
    document.querySelectorAll('.novedades__fila').forEach(fila => {
        fila.addEventListener('click', () => {
            marcarVistas();
            navegar(fila.dataset.ruta);
        });
    });

    document.getElementById('btn-vistas')?.addEventListener('click', marcarVistas);

    document.getElementById('btn-permiso-avisos')?.addEventListener('click', async () => {
        await pedirPermisoAvisos();
        pintarNovedades(novedadesPendientes());
    });
}

export async function init() {
    const esSoporte = sesion?.userType === Rol.SOPORTE;
    // Soporte no es de ningún jardín: ni logo propio ni novedades (BL-74).
    if (!esSoporte) cargarLogo();

    // Navegación de las tarjetas
    document.querySelectorAll('.menu-card').forEach(card => {
        card.addEventListener('click', () => navegar(card.dataset.ruta));
    });

    // Novedades: lo que haya ahora y lo que vaya llegando mientras se mira el menú.
    // Al abrir el menú se pregunta al servidor, porque es la pantalla a la que
    // se llega tras iniciar sesión y la consulta del arranque fue sin sesión.
    if (!esSoporte) {
        cargarProximoEvento();
        pintarNovedades(novedadesPendientes());
        cargarAvisos();
        dejarDeEscuchar = suscribir((novedades) => {
            pintarNovedades(novedades);
            if (novedades.some(n => n.tipo === TipoNovedad.AVISO)) cargarAvisos();
        });
        consultarAhora();
    } else {
        cargarEspacio();
    }

    document.getElementById('btn-clave')?.addEventListener('click', () => navegar('cambiar-contrasena'));

    // Cerrar sesión
    document.getElementById('btn-logout')?.addEventListener('click', async () => {
        olvidarNovedades();
        await Casos.cerrarSesion.ejecutar();
        navegar('login');
    });

    // Portada del director (BL-58). Va después de las novedades y antes del
    // pie, y si falla no se dice nada: son cifras de adorno, y un error aquí
    // taparía el menú entero, que es lo único que el director necesita de
    // verdad para trabajar.
    if (sesion?.userType === Rol.DIRECTOR) {
        try {
            pintarPortada(await Casos.obtenerResumenDelColegio.ejecutar());
        } catch (e) {
            console.error('No se pudo cargar la portada del colegio:', e);
        }
    }

    // Pie con datos del colegio — sólo para padre y profesional (regla de MenuScreen.kt)
    const pie = document.getElementById('menu-footer');
    if (!pie) return;

    try {
        const colegioId = await resolverColegioId(sesion);
        if (!colegioId) {
            pie.hidden = true;          // sin colegio no se pinta un recuadro vacío
            return;
        }
        const colegio = await Casos.obtenerColegio.ejecutar(colegioId);
        pie.innerHTML = html`
            <p class="menu-footer__name">${colegio.nombre}</p>
            <p class="menu-footer__addr">${colegio.direccion}</p>`;
    } catch (e) {
        pie.innerHTML = html`<p class="menu-footer__addr">No se pudieron cargar los datos del colegio.</p>`;
    }
}

/**
 * Espejo de la primera mitad de MenuViewModel.fetchColegioDetails().
 *
 * `login.php` selecciona `NULL as colegio_id` para los padres (línea 78), así que la
 * sesión de un padre nunca trae colegio. Android lo resuelve pidiendo sus hijos y
 * tomando el colegio del primero; aquí se hace igual.
 */
async function resolverColegioId(sesion) {
    if (sesion?.colegioId) return sesion.colegioId;
    if (sesion?.userType !== Rol.PADRE) return null;

    const hijos = await Casos.obtenerHijos.ejecutar(sesion);
    return hijos.find(h => h.colegioId)?.colegioId ?? null;
}
