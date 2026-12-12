/**
 * agregar-ninos-grupo.page.js — Agregar varios niños a un grupo (2026-12-11).
 *
 * Se llega desde el Directorio con un grupo elegido. Lista a todos los niños
 * del jardín, con buscador y los grupos en que ya está cada uno; los que ya
 * están en este grupo salen marcados y en gris. Agregar no los saca de sus
 * otros grupos. Al terminar vuelve al Directorio, en el mismo grupo.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { ordenarNinos, filtrarNinos, iniciales, colorDeNino } from '../../domain/entities/Directorio.js';
import { textoGruposDe, estaEnGrupo, textoBotonAgregar, textoAgregados } from '../../domain/entities/GruposDelNino.js';
import { html, crudo }         from '../components/html.js';
import { topBar, spinner, estadoVacio, bloqueError } from '../components/ui.js';
import { avisoExito, avisoError } from '../components/avisos.js';

let grupo = null;            // { id, nombre }
let ninos = [];
let gruposPorNino = new Map();
let marcados = new Set();    // ids (texto) de los niños por agregar
let termino = '';

export function render() {
    if (EstadoRuta.grupo) grupo = EstadoRuta.grupo;
    marcados = new Set();
    termino = '';
    if (!grupo) {
        return html`<div class="page">${crudo(topBar({ titulo: 'Agregar niños', volverA: 'directorio' }))}
            <div class="page-content">${crudo(bloqueError('No se indicó el grupo. Vuelva al directorio.'))}</div></div>`;
    }
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: `Agregar niños a ${grupo.nombre}`, volverA: 'directorio' }))}
            <div class="page-content page-content--con-barra">
                <div class="dir-buscar">
                    <span class="material-icons">search</span>
                    <input class="field__input" id="agr-buscar" type="search" placeholder="Buscar en todo el jardín…"
                           aria-label="Buscar en todo el jardín" autocomplete="off" />
                </div>
                <p class="dir-resumen">Marque los niños que quiere agregar. Seguirán también en sus otros grupos.</p>
                <div id="agr-lista">${crudo(spinner('Cargando niños…'))}</div>
            </div>
            <div class="barra-fija">
                <button class="btn btn--primary btn--block" id="agr-guardar" disabled>
                    <span class="material-icons">group_add</span><span class="btn__label" id="agr-texto">${textoBotonAgregar(0, grupo.nombre)}</span>
                </button>
            </div>
        </div>`;
}

function pintarLista() {
    const cont = document.getElementById('agr-lista');
    if (!ninos.length) { cont.innerHTML = estadoVacio('El jardín todavía no tiene niños.', 'person_off'); return; }
    const visibles = filtrarNinos(ninos, termino);
    if (!visibles.length) { cont.innerHTML = estadoVacio('Ningún niño coincide con la búsqueda.', 'search_off'); return; }
    cont.innerHTML = visibles.map(n => {
        const suyos = gruposPorNino.get(Number(n.id)) ?? [];
        const ya = estaEnGrupo(suyos, grupo.id);
        return html`
            <label class="check-nino${crudo(ya ? ' check-nino--ya' : '')}">
                <input type="checkbox" value="${n.id}"${crudo(ya ? ' checked disabled' : (marcados.has(String(n.id)) ? ' checked' : ''))} />
                <span class="nino__avatar" style="background:${colorDeNino(n.id)}">${iniciales(n)}</span>
                <span class="nino__datos">
                    <span class="nino__nombre">${n.nombres} ${n.apellidos}</span>
                    <span class="nino__sub">${ya ? `Ya está en ${grupo.nombre}` : textoGruposDe(suyos)}</span>
                </span>
            </label>`;
    }).join('');
}

function pintarBoton() {
    document.getElementById('agr-texto').textContent = textoBotonAgregar(marcados.size, grupo.nombre);
    document.getElementById('agr-guardar').disabled = marcados.size === 0;
}

export async function init() {
    if (!grupo) return;
    const cont = document.getElementById('agr-lista');
    const buscar = document.getElementById('agr-buscar');
    const guardar = document.getElementById('agr-guardar');
    try {
        const [todos, mapa] = await Promise.all([
            Casos.listarEstudiantes.ejecutar(),
            Casos.gestionarGruposDelNino.gruposPorNino(),
        ]);
        ninos = ordenarNinos(todos);
        gruposPorNino = mapa;
    } catch (e) {
        cont.innerHTML = bloqueError(e.message);
        return;
    }
    pintarLista();

    buscar.addEventListener('input', () => { termino = buscar.value; pintarLista(); });
    cont.addEventListener('change', (e) => {
        const c = e.target.closest('input[type=checkbox]');
        if (!c || c.disabled) return;
        if (c.checked) marcados.add(c.value); else marcados.delete(c.value);
        pintarBoton();
    });
    guardar.addEventListener('click', async () => {
        if (!marcados.size) return;
        guardar.disabled = true;
        document.getElementById('agr-texto').textContent = 'Agregando…';
        try {
            const { agregados, fallidos } = await Casos.gestionarGruposDelNino.agregarNinosAGrupo(grupo.id, [...marcados].map(Number));
            if (agregados) avisoExito(textoAgregados(agregados, grupo.nombre));
            if (fallidos.length) {
                const nombres = fallidos.map(f => ninos.find(n => Number(n.id) === f.estudianteId)?.nombres ?? `#${f.estudianteId}`);
                avisoError(`No se pudo agregar a ${nombres.join(', ')}: ${fallidos[0].error}`);
                // Se quedan marcados sólo los que fallaron, para reintentar.
                marcados = new Set(fallidos.map(f => String(f.estudianteId)));
                gruposPorNino = await Casos.gestionarGruposDelNino.gruposPorNino().catch(() => gruposPorNino);
                pintarLista();
                pintarBoton();
                return;
            }
            navegar('directorio');
        } catch (e) {
            avisoError(e.message);
            pintarBoton();
        }
    });
}
