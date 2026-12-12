/**
 * directorio.page.js — El directorio del director (2026-12-11).
 *
 * Elige un grupo → salen sus niños en orden alfabético, con buscador → al
 * tocar uno se abre su ficha con los acudientes (ficha-estudiante). El grupo y
 * la búsqueda se conservan al volver de la ficha.
 */
import { Casos }      from '../../core/container.js';
import { navegar }    from '../router/index.js';
import { filtrarNinos, iniciales, colorDeNino, textoEdadCorta, textoResumenGrupo,
         TEXTO_ELIJA_GRUPO, TEXTO_GRUPO_VACIO, TEXTO_SIN_COINCIDENCIAS } from '../../domain/entities/Directorio.js';
import { html, crudo } from '../components/html.js';
import { topBar, spinner, estadoVacio, bloqueError } from '../components/ui.js';
import { hoyIso }     from '../components/formato.js';

let grupoId = '';
let termino = '';
let grupos = [];
let ninos = [];

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Directorio', volverA: 'menu' }))}
            <div class="page-content">
                <div class="field">
                    <label class="field__label" for="dir-grupo">Grupo</label>
                    <select class="field__input field__select" id="dir-grupo" disabled>
                        <option value="">Cargando grupos…</option>
                    </select>
                </div>
                <div class="dir-buscar" id="dir-bloque-buscar" hidden>
                    <span class="material-icons">search</span>
                    <input class="field__input" id="dir-buscar" type="search" placeholder="Buscar por nombre…"
                           aria-label="Buscar por nombre" autocomplete="off" />
                </div>
                <div id="dir-contenido"></div>
            </div>
        </div>`;
}

function pintarLista() {
    const cont = document.getElementById('dir-contenido');
    if (!grupoId) { cont.innerHTML = estadoVacio(TEXTO_ELIJA_GRUPO, 'groups'); return; }
    if (!ninos.length) { cont.innerHTML = estadoVacio(TEXTO_GRUPO_VACIO, 'person_off'); return; }
    const visibles = filtrarNinos(ninos, termino);
    const grupo = grupos.find(g => String(g.id) === String(grupoId));
    const hoy = hoyIso();
    cont.innerHTML = html`<p class="dir-resumen">${textoResumenGrupo(ninos.length, visibles.length, grupo?.nombreGrupo ?? '')}</p>`
        + (visibles.length
            ? visibles.map(n => html`
                <button class="nino" data-id="${n.id}">
                    <span class="nino__avatar" style="background:${colorDeNino(n.id)}">${iniciales(n)}</span>
                    <span class="nino__datos">
                        <span class="nino__nombre">${n.nombres} ${n.apellidos}</span>
                        <span class="nino__sub">${textoEdadCorta(n.fechaNacimiento, hoy) || 'Sin fecha de nacimiento'}</span>
                    </span>
                    <span class="material-icons nino__flecha">chevron_right</span>
                </button>`).join('')
            : estadoVacio(TEXTO_SIN_COINCIDENCIAS, 'search_off'));
}

export async function init() {
    const sel = document.getElementById('dir-grupo');
    const cont = document.getElementById('dir-contenido');
    const bloqueBuscar = document.getElementById('dir-bloque-buscar');
    const buscar = document.getElementById('dir-buscar');

    const cargarNinos = async () => {
        bloqueBuscar.hidden = !grupoId;
        if (!grupoId) { ninos = []; pintarLista(); return; }
        cont.innerHTML = spinner('Cargando niños…');
        try {
            ninos = await Casos.consultarDirectorio.ninosDelGrupo(grupoId);
            pintarLista();
        } catch (e) {
            cont.innerHTML = bloqueError(e.message);
        }
    };

    try {
        grupos = await Casos.obtenerGruposDelUsuario.ejecutar(Casos.obtenerSesion.ejecutar());
    } catch (e) {
        cont.innerHTML = bloqueError(e.message);
        return;
    }
    if (!grupos.length) {
        sel.innerHTML = '<option value="">Sin grupos</option>';
        cont.innerHTML = estadoVacio('El jardín todavía no tiene grupos. Créelos en Crear Grupo.', 'group_off');
        return;
    }
    // Si el grupo recordado ya no existe, se empieza de cero.
    if (grupoId && !grupos.some(g => String(g.id) === String(grupoId))) { grupoId = ''; termino = ''; }
    sel.innerHTML = html`<option value="">Seleccione un grupo…</option>`
        + grupos.map(g => html`<option value="${g.id}"${crudo(String(g.id) === String(grupoId) ? ' selected' : '')}>${g.nombreGrupo}</option>`).join('');
    sel.disabled = false;
    buscar.value = termino;

    sel.addEventListener('change', () => { grupoId = sel.value; termino = ''; buscar.value = ''; cargarNinos(); });
    buscar.addEventListener('input', () => { termino = buscar.value; pintarLista(); });
    cont.addEventListener('click', (e) => {
        const fila = e.target.closest('.nino[data-id]');
        if (!fila) return;
        const nino = ninos.find(n => String(n.id) === fila.dataset.id);
        const grupo = grupos.find(g => String(g.id) === String(grupoId));
        if (nino) navegar('ficha-estudiante', { estudiante: nino, grupo: { id: grupo.id, nombre: grupo.nombreGrupo } });
    });

    await cargarNinos();
}
