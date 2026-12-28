/**
 * corregir-cuenta.page.js — Soporte corrige el correo o el documento de un
 * acudiente con la misma cuenta en dos jardines (2026-12-28). Se llega desde
 * "Usuarios"; antes era por SQL en phpMyAdmin.
 */
import { Casos }               from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { TIPOS_DOCUMENTO_CUENTA, nombreTipoDocumento, cambiosDeCuenta, validarCorreccion } from '../../domain/entities/Cuenta.js';
import { html, crudo }         from '../components/html.js';
import { topBar, seccion, campoTexto, campoSelect, botonPrimario, estadoVacio, spinner, bloqueError } from '../components/ui.js';
import { avisoError, avisoExito } from '../components/avisos.js';
import { abrirDialogo }        from '../components/dialogo.js';

let id = null;
let busqueda = '';
let cuenta = null;

/** De vuelta en "Usuarios" se repite la búsqueda, para ver el cambio. */
export const estadoAlVolver = () => ({ busqueda });

export function render() {
    id = EstadoRuta.cuentaId ?? null;
    busqueda = EstadoRuta.busqueda ?? '';
    cuenta = null;
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Corregir correo o documento', volverA: 'usuarios' }))}
            <div class="page-content" id="contenido">${crudo(id ? spinner() : estadoVacio('Busque la cuenta en Usuarios.', 'person_search'))}</div>
        </div>`;
}

const formulario = () => html`
    ${crudo(seccion(cuenta.nombre, html`
        <p class="jardin__dato"><span class="material-icons">domain</span>${cuenta.jardines.join(', ')}</p>
        <div class="franja franja--azul"><span class="material-icons">info</span>
            <span>Usa la misma cuenta en más de un jardín: por eso las direcciones no pueden cambiar estos datos. Escriba sólo lo que quiera corregir.</span></div>`))}
    ${crudo(seccion('Correo', html`
        <p class="jardin__dato"><span class="material-icons">mail</span><span>Actual: <strong>${cuenta.email || 'Sin correo'}</strong></span></p>
        ${crudo(campoTexto({ id: 'c-email', etiqueta: 'Correo nuevo', tipo: 'email', placeholder: 'Sin cambio' }))}`))}
    ${crudo(seccion('Documento', html`
        <p class="jardin__dato"><span class="material-icons">badge</span><span>Actual: <strong>${nombreTipoDocumento(cuenta.tipoDocumento)}, termina en ${cuenta.documentoFinal}</strong></span></p>
        <div class="dos-campos">
            ${crudo(campoSelect({ id: 'c-tipo', etiqueta: 'Tipo nuevo', placeholder: 'Sin cambio', opciones: TIPOS_DOCUMENTO_CUENTA }))}
            ${crudo(campoTexto({ id: 'c-documento', etiqueta: 'Número nuevo', placeholder: 'Sin cambio' }))}
        </div>`))}
    ${crudo(botonPrimario({ id: 'btn-revisar', texto: 'Revisar y guardar', icono: 'arrow_forward' }))}`;

async function revisar() {
    const valor = (campo) => document.getElementById(campo).value.trim();
    const nuevo = { email: valor('c-email'), tipoDocumento: valor('c-tipo'), documento: valor('c-documento') };
    const error = validarCorreccion(cuenta, nuevo);
    if (error) { avisoError(error); return; }

    const cambios = cambiosDeCuenta(cuenta, nuevo);
    const { valor: respuesta, datos: confirmado } = await abrirDialogo({
        titulo: '¿Corregir esta cuenta?',
        parrafos: [`${cuenta.nombre}, acudiente en ${cuenta.jardines.join(' y ')}.`],
        cuerpo: cambios.map(c => html`<div class="cambio-dato"><span>${c.campo}</span><s>${c.antes}</s><strong>${c.ahora}</strong></div>`).join('')
            + html`<p>${cambios.some(c => c.campo === 'Correo') ? 'Desde ahora entra con el correo nuevo. ' : ''}Su contraseña y lo que ve de sus hijos no cambian.</p>
                   <label class="choice"><input type="checkbox" id="c-confirmado" /><span>La familia me confirmó el dato correcto.</span></label>`,
        botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Sí, corregir', valor: 'si' }],
        leer: (el) => el.querySelector('#c-confirmado').checked,
    });
    if (respuesta !== 'si') return;

    const btn = document.getElementById('btn-revisar');
    btn.disabled = true;
    try {
        const r = await Casos.atenderCuentas.corregir(cuenta, nuevo, confirmado);
        avisoExito(r.mensaje);
        navegar('usuarios', { busqueda: nuevo.email || busqueda });
    } catch (e) {
        avisoError(e.message);
        btn.disabled = false;
    }
}

export async function init() {
    if (!id) return;
    const contenido = document.getElementById('contenido');
    try {
        cuenta = await Casos.atenderCuentas.verParaCorregir(id);
        if (!contenido.isConnected) return;
        contenido.innerHTML = formulario();
        document.getElementById('btn-revisar').addEventListener('click', revisar);
    } catch (e) {
        contenido.innerHTML = bloqueError(e.message);
    }
}
