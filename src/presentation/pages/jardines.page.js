/**
 * jardines.page.js — Los jardines de AgendaKids, para soporte (BL-74).
 * Sólo web: soporte trabaja desde el computador.
 *
 * Una tarjeta por jardín con su dirección, sus cifras y si ya tiene logo (y si
 * no, con qué nombre subirlo, BL-75). Ningún dato de niños ni de familias.
 * Desde el 2026-11-20, cada tarjeta lleva "Editar" (datos del jardín y de sus
 * directores), y desde el 2026-12-15 su estado (en prueba, activo, suspendido),
 * filtros y "Ver jardín" (pantalla ver-jardin). Lo que hay que atender va primero.
 */
import { Casos }        from '../../core/container.js';
import { navegar }      from '../router/index.js';
import { textoCifras, textoLogo } from '../../domain/entities/Jardin.js';
import { situacion, ordenar, filtrar, FILTROS, textoActividad } from '../../domain/entities/EstadoJardin.js';
import { html, crudo }  from '../components/html.js';
import { topBar, spinner, estadoVacio, bloqueError } from '../components/ui.js';
import { pastilla, franja } from '../components/estadoJardin.js';
import { fechaCorta }   from '../components/formato.js';

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Jardines', volverA: 'menu' }))}
            <div class="page-content">
                <div class="filtros" id="filtros" role="group" aria-label="Filtrar jardines" hidden></div>
                <div class="lista-jardines" id="lista-jardines"></div>
            </div>
            <button class="fab fab--extendida" id="btn-alta" title="Nuevo jardín" aria-label="Nuevo jardín">
                <span class="material-icons">add</span><span>Nuevo jardín</span>
            </button>
        </div>`;
}

let jardines = [];
let hoy = null;
let hayEstados = false;
let filtro = 'todos';

function tarjeta(j) {
    const s = situacion(j, hoy);
    const directores = j.directores.length
        ? j.directores.map(d => `${d.nombre} (${d.email})`).join(', ')
        : 'Sin director';
    return html`
        <article class="card card--section jardin${s.clave === 'suspendido' ? ' jardin--suspendido' : ''}">
            <div class="jardin__cabeza">
                <h2 class="card__title">${j.nombre}</h2>
                ${crudo(hayEstados ? pastilla(s) : '')}
            </div>
            <div class="card__body">
                ${crudo(hayEstados ? franja(s.aviso) : '')}
                <p class="jardin__dato"><span class="material-icons">badge</span>${directores}</p>
                ${crudo(j.direccion ? html`<p class="jardin__dato"><span class="material-icons">place</span>${j.direccion}</p>` : '')}
                <p class="jardin__dato"><span class="material-icons">groups</span>${textoCifras(j)}</p>
                ${crudo(hayEstados ? html`<p class="jardin__dato"><span class="material-icons">schedule</span>${textoActividad(j.ultimaActividad, hoy)}</p>` : '')}
                <p class="jardin__dato${j.logo ? '' : ' jardin__dato--aviso'}"><span class="material-icons">image</span>${textoLogo(j)}</p>
                <p class="jardin__pie">Número del jardín: ${j.id}${j.creado ? ` · Alta: ${fechaCorta(j.creado)}` : ''}</p>
                <div class="acciones-fila">
                    ${crudo(hayEstados ? html`<button class="btn btn--primary" data-ver="${j.id}">
                        <span class="material-icons">visibility</span><span class="btn__label">Ver jardín</span>
                    </button>` : '')}
                    <button class="btn btn--outlined" data-editar="${j.id}">
                        <span class="material-icons">edit</span><span class="btn__label">Editar</span>
                    </button>
                </div>
            </div>
        </article>`;
}

function pintar() {
    const cajaFiltros = document.getElementById('filtros');
    cajaFiltros.hidden = !hayEstados || !jardines.length;
    cajaFiltros.innerHTML = FILTROS.map(f => html`
        <button class="filtro${f.id === filtro ? ' filtro--activo' : ''}" data-filtro="${f.id}" aria-pressed="${f.id === filtro}">${f.texto} · ${filtrar(jardines, f.id, hoy).length}</button>`).join('');
    const visibles = hayEstados ? filtrar(jardines, filtro, hoy) : jardines;
    document.getElementById('lista-jardines').innerHTML = visibles.length
        ? visibles.map(tarjeta).join('')
        : jardines.length
            ? estadoVacio(filtro === 'atender' ? 'No hay pruebas por atender.' : 'No hay jardines en este estado.', 'check_circle')
            : estadoVacio('Todavía no hay jardines. Toque "Nuevo jardín" para dar de alta el primero.', 'domain');
}

export async function init() {
    filtro = 'todos';
    document.getElementById('btn-alta').addEventListener('click', () => navegar('alta-jardin', hayEstados ? { hoy } : {}));
    document.getElementById('filtros').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-filtro]');
        if (b) { filtro = b.dataset.filtro; pintar(); }
    });
    const lista = document.getElementById('lista-jardines');
    lista.addEventListener('click', (ev) => {
        const ver = ev.target.closest('[data-ver]');
        if (ver) { navegar('ver-jardin', { jardinId: Number(ver.dataset.ver) }); return; }
        const boton = ev.target.closest('[data-editar]');
        const jardin = boton && jardines.find(j => j.id === Number(boton.dataset.editar));
        if (jardin) navegar('editar-jardin', { jardin });
    });
    lista.innerHTML = spinner('Cargando jardines…');
    try {
        const r = await Casos.administrarJardines.listar();
        hoy = r.hoy;
        hayEstados = r.hayEstados;
        jardines = hayEstados ? ordenar(r.jardines, hoy) : r.jardines;
        pintar();
    } catch (e) {
        lista.innerHTML = bloqueError(e.message);
    }
}
