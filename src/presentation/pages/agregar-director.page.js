/**
 * agregar-director.page.js — Soporte agrega otro director a un jardín
 * (2026-12-15), con los mismos permisos que el actual. La contraseña inicial la
 * genera el servidor y sólo se ve aquí, una vez. Se llega desde "Ver jardín".
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { TIPOS_DOCUMENTO_DIRECTOR } from '../../domain/entities/Jardin.js';
import { html, crudo }         from '../components/html.js';
import { topBar, seccion, campoTexto, campoSelect, botonPrimario, botonSecundario, estadoVacio } from '../components/ui.js';
import { avisoError }          from '../components/avisos.js';

let jardin = null;   // { id, nombre }

/** La flecha de atrás vuelve a la ficha de este jardín. */
export const estadoAlVolver = () => (jardin ? { jardinId: jardin.id } : {});

export function render() {
    jardin = EstadoRuta.jardin ?? null;
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Agregar director', volverA: jardin ? 'ver-jardin' : 'jardines' }))}
            <div class="page-content" id="contenido">${crudo(!jardin
                ? estadoVacio('Elija el jardín desde la lista de jardines.', 'domain')
                : html`
                <div class="franja franja--azul"><span class="material-icons">info</span>
                    <span>Tendrá los <b>mismos permisos</b> que la dirección actual de <b>${jardin.nombre}</b>.</span></div>
                ${crudo(seccion('Sus datos', [
                    campoTexto({ id: 'd-nombres', etiqueta: 'Nombres', requerido: true }),
                    campoTexto({ id: 'd-apellidos', etiqueta: 'Apellidos', requerido: true }),
                    campoSelect({ id: 'd-tipo', etiqueta: 'Tipo de documento', placeholder: '', valor: 'CC',
                                  opciones: TIPOS_DOCUMENTO_DIRECTOR.map(t => ({ valor: t.valor, etiqueta: t.etiqueta })) }),
                    campoTexto({ id: 'd-documento', etiqueta: 'Número de documento', requerido: true }),
                    campoTexto({ id: 'd-email', etiqueta: 'Correo (con este entra a AgendaKids)', tipo: 'email', requerido: true }),
                    campoTexto({ id: 'd-telefono', etiqueta: 'Teléfono', tipo: 'tel' }),
                    '<p class="field__ayuda">Al guardar se genera su contraseña inicial.</p>',
                ].join('')))}
                ${crudo(botonPrimario({ id: 'btn-agregar', texto: 'Agregar director', icono: 'person_add' }))}`)}
            </div>
        </div>`;
}

export function init() {
    const btn = document.getElementById('btn-agregar');
    if (!btn) return;
    const valor = (id) => document.getElementById(id).value;
    btn.addEventListener('click', async () => {
        btn.disabled = true;
        btn.querySelector('.btn__label').textContent = 'Agregando…';
        try {
            mostrarResumen(await Casos.administrarJardines.agregarDirector(jardin.id, {
                nombres: valor('d-nombres'), apellidos: valor('d-apellidos'), tipoDocumento: valor('d-tipo'),
                documento: valor('d-documento'), email: valor('d-email'), telefono: valor('d-telefono'),
            }));
        } catch (e) {
            avisoError(e.message);
            btn.disabled = false;
            btn.querySelector('.btn__label').textContent = 'Agregar director';
        }
    });
}

function mostrarResumen(r) {
    const contenido = document.getElementById('contenido');
    if (!contenido) return;
    contenido.innerHTML = html`
        ${crudo(seccion(`Se agregó a ${r.director.nombre}`, html`
            <p>Entréguele estos datos para su primer ingreso:</p>
            <p class="jardin__dato"><span class="material-icons">mail</span><span>Correo: <strong>${r.director.email}</strong></span></p>
            <div class="cuenta__clave">
                <p class="jardin__dato"><span class="material-icons">key</span>Contraseña inicial:</p>
                <p class="cuenta__clave-texto">${r.contrasena}</p>
                <p class="field__ayuda">No se volverá a mostrar. Cópiela ahora.</p>
            </div>`))}
        ${crudo(botonSecundario({ id: 'btn-volver', texto: 'Volver al jardín', icono: 'arrow_back', ancho: true }))}`;
    document.getElementById('btn-volver').addEventListener('click', () => navegar('ver-jardin', { jardinId: jardin.id }));
}
