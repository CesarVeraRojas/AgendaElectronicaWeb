/**
 * directorio.page.js — El directorio del director (2026-12-11).
 *
 * Elige un grupo → salen sus niños en orden alfabético, con buscador → al
 * tocar uno se abre su ficha con los acudientes (ficha-estudiante). El grupo y
 * la búsqueda se conservan al volver de la ficha.
 *
 * Un niño puede estar en varios grupos (2026-12-11): cada fila dice en qué
 * otros grupos está ("También en Exploradores"), "Agregar niños a <grupo>"
 * abre la lista de todo el jardín y el ícono de cada fila lo quita del grupo
 * (con confirmación; nunca de su único grupo).
 */
import { Casos }      from '../../core/container.js';
import { navegar }    from '../router/index.js';
import { filtrarNinos, textoEdadCorta, textoResumenGrupo,
         TEXTO_ELIJA_GRUPO, TEXTO_GRUPO_VACIO, TEXTO_SIN_COINCIDENCIAS } from '../../domain/entities/Directorio.js';
import { textoTambienEn, confirmacionQuitar, avisoUltimoGrupo, puedeQuitarse } from '../../domain/entities/GruposDelNino.js';
import { textoCuantosRetirados } from '../../domain/entities/Retiro.js';
import { avatarNino } from '../components/avatarNino.js';
import { html, crudo } from '../components/html.js';
import { confirmar, informar } from '../components/dialogo.js';
import { avisoExito, avisoError } from '../components/avisos.js';
import { topBar, spinner, estadoVacio, bloqueError } from '../components/ui.js';
import { hoyIso }     from '../components/formato.js';

let grupoId = '';
let termino = '';
let grupos = [];
let ninos = [];
let gruposPorNino = new Map();   // estudianteId → [{id, nombre}]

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
                <div class="dir-acciones" id="dir-acciones" hidden>
                    <button class="btn btn--primary btn--block" id="dir-agregar">
                        <span class="material-icons">group_add</span><span class="btn__label" id="dir-agregar-texto">Agregar niños</span>
                    </button>
                </div>
                <div class="dir-buscar" id="dir-bloque-buscar" hidden>
                    <span class="material-icons">search</span>
                    <input class="field__input" id="dir-buscar" type="search" placeholder="Buscar por nombre…"
                           aria-label="Buscar por nombre" autocomplete="off" />
                </div>
                <div id="dir-contenido"></div>
                <div id="dir-retirados"></div>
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
            ? visibles.map(n => {
                const tambien = textoTambienEn(gruposPorNino.get(Number(n.id)) ?? [], grupoId);
                return html`
                <div class="nino-fila">
                    <button class="nino" data-id="${n.id}">
                        ${crudo(avatarNino(n))}
                        <span class="nino__datos">
                            <span class="nino__nombre">${n.nombres} ${n.apellidos}</span>
                            <span class="nino__sub">${textoEdadCorta(n.fechaNacimiento, hoy) || 'Sin fecha de nacimiento'}${crudo(tambien
                                ? html` · <span class="nino__otros">${tambien}</span>` : '')}</span>
                        </span>
                    </button>
                    <button class="nino__quitar" data-quitar="${n.id}" title="Quitar del grupo" aria-label="Quitar a ${n.nombres} del grupo">
                        <span class="material-icons">person_remove</span>
                    </button>
                </div>`; }).join('')
            : estadoVacio(TEXTO_SIN_COINCIDENCIAS, 'search_off'));
}

export async function init() {
    const sel = document.getElementById('dir-grupo');
    const cont = document.getElementById('dir-contenido');
    const bloqueBuscar = document.getElementById('dir-bloque-buscar');
    const buscar = document.getElementById('dir-buscar');
    const acciones = document.getElementById('dir-acciones');
    // Los retirados (2026-12-29). Es un atajo: si falla o no hay, no se pinta.
    Casos.retirarNino.listar().then(retirados => {
        const zona = document.getElementById('dir-retirados');
        if (!zona || !retirados.length) return;
        zona.innerHTML = html`
            <button class="opcion" id="dir-ver-retirados">
                <span class="material-icons">person_off</span>
                <span class="nino__datos"><b>Niños retirados</b><small>${textoCuantosRetirados(retirados.length)}</small></span>
                <span class="material-icons">chevron_right</span>
            </button>`;
        document.getElementById('dir-ver-retirados').addEventListener('click', () => navegar('ninos-retirados'));
    }).catch(() => {});
    const grupoActual = () => grupos.find(g => String(g.id) === String(grupoId));

    const cargarNinos = async () => {
        bloqueBuscar.hidden = !grupoId;
        acciones.hidden = !grupoId;
        if (grupoId) document.getElementById('dir-agregar-texto').textContent = `Agregar niños a ${grupoActual()?.nombreGrupo ?? ''}`;
        if (!grupoId) { ninos = []; pintarLista(); return; }
        cont.innerHTML = spinner('Cargando niños…');
        try {
            // Los grupos de cada niño son un adorno: si fallan, la lista sale igual.
            const [lista, mapa] = await Promise.all([
                Casos.consultarDirectorio.ninosDelGrupo(grupoId),
                Casos.gestionarGruposDelNino.gruposPorNino().catch(() => new Map()),
            ]);
            ninos = lista;
            gruposPorNino = mapa;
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
    document.getElementById('dir-agregar').addEventListener('click', () => {
        const g = grupoActual();
        if (g) navegar('agregar-ninos-grupo', { grupo: { id: g.id, nombre: g.nombreGrupo } });
    });
    cont.addEventListener('click', async (e) => {
        const q = e.target.closest('[data-quitar]');
        if (q) {
            const nino = ninos.find(n => String(n.id) === q.dataset.quitar);
            const g = grupoActual();
            if (!nino || !g) return;
            const grupo = { id: g.id, nombre: g.nombreGrupo };
            const suyos = gruposPorNino.get(Number(nino.id));
            // Sin la lista de sus grupos no se sabe si es el último: decide el servidor.
            if (suyos && !puedeQuitarse(suyos)) { await informar(avisoUltimoGrupo(nino, grupo)); return; }
            if (!await confirmar({ ...confirmacionQuitar(nino, grupo, suyos ?? []), aceptar: 'Sí, quitar', peligro: true })) return;
            try {
                await Casos.gestionarGruposDelNino.quitarDeGrupo(nino, grupo, suyos ?? null);
                avisoExito(`${nino.nombres} ya no está en ${grupo.nombre}.`);
                await cargarNinos();
            } catch (err) {
                if (err.status === 409) await informar(avisoUltimoGrupo(nino, grupo));
                else avisoError(err.message);
            }
            return;
        }
        const fila = e.target.closest('.nino[data-id]');
        if (!fila) return;
        const nino = ninos.find(n => String(n.id) === fila.dataset.id);
        const grupo = grupos.find(g => String(g.id) === String(grupoId));
        if (nino) navegar('ficha-estudiante', { estudiante: nino, grupo: { id: grupo.id, nombre: grupo.nombreGrupo } });
    });

    await cargarNinos();
}
