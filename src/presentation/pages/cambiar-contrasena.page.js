/**
 * cambiar-contrasena.page.js — Cada quien cambia su contraseña (2026-12-28).
 * Se llega desde el enlace al pie del menú, en los cuatro roles.
 */
import { Casos }        from '../../core/container.js';
import { navegar }      from '../router/index.js';
import { Rol }          from '../../domain/entities/Sesion.js';
import { MIN_CONTRASENA, reglasContrasena, validarCambioContrasena, textoSesionesCerradas } from '../../domain/entities/Contrasena.js';
import { html, crudo }  from '../components/html.js';
import { topBar, seccion, botonPrimario } from '../components/ui.js';
import { informar }     from '../components/dialogo.js';

const campo = (id, etiqueta, autocompletar) => html`
    <div class="field">
        <label class="field__label" for="${id}">${etiqueta} *</label>
        <div class="campo-clave">
            <input class="field__input" type="password" id="${id}" autocomplete="${autocompletar}" required />
            <button type="button" class="campo-clave__ojo" data-ojo="${id}" aria-label="Mostrar la contraseña" aria-pressed="false">
                <span class="material-icons">visibility</span>
            </button>
        </div>
    </div>`;

const regla = (id, texto) => html`
    <p class="regla" id="regla-${id}"><span class="material-icons" aria-hidden="true">radio_button_unchecked</span><span>${texto}</span></p>`;

export function render() {
    const sesion = Casos.obtenerSesion.ejecutar();
    const olvido = sesion?.userType === Rol.SOPORTE ? ''
        : '<p class="field__ayuda campo-clave__olvido">¿No recuerda la actual? Pida ayuda al jardín para que le den una temporal.</p>';
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Cambiar mi contraseña', volverA: 'menu' }))}
            <form class="page-content" id="form-clave" novalidate>
                <input type="email" autocomplete="username" value="${sesion?.email ?? ''}" hidden />
                ${crudo(seccion('Su contraseña', [
                    campo('actual', 'Contraseña actual', 'current-password'),
                    campo('nueva', 'Contraseña nueva', 'new-password'),
                    `<div class="reglas">${regla('largo', `Al menos ${MIN_CONTRASENA} caracteres`)}${regla('mezcla', 'Al menos una letra y un número')}</div>`,
                    campo('repetida', 'Repita la contraseña nueva', 'new-password'),
                    `<div class="reglas">${regla('iguales', 'Las dos contraseñas nuevas son iguales')}</div>`,
                ].join('')))}
                <div class="franja franja--azul"><span class="material-icons">info</span>
                    <span>Al guardar, se cierra su sesión en los demás celulares y computadores. En este sigue abierta.</span></div>
                <div id="clave-error" class="alert alert--error" role="alert" hidden></div>
                ${crudo(botonPrimario({ id: 'btn-guardar', texto: 'Guardar contraseña', icono: 'save', deshabilitado: true }))}
                ${crudo(olvido)}
            </form>
        </div>`;
}

export function init() {
    const el = (id) => document.getElementById(id);
    const btn = el('btn-guardar');
    const datos = () => ({ actual: el('actual').value, nueva: el('nueva').value, repetida: el('repetida').value });

    const revisar = () => {
        const d = datos();
        for (const [id, cumple] of Object.entries(reglasContrasena(d.nueva, d.repetida))) {
            el(`regla-${id}`).classList.toggle('regla--si', cumple);
            el(`regla-${id}`).querySelector('.material-icons').textContent = cumple ? 'check_circle' : 'radio_button_unchecked';
        }
        const r = reglasContrasena(d.nueva, d.repetida);
        btn.disabled = !(d.actual && r.largo && r.mezcla && r.iguales);
    };
    el('form-clave').addEventListener('input', () => { el('clave-error').hidden = true; revisar(); });

    document.querySelectorAll('[data-ojo]').forEach(ojo => ojo.addEventListener('click', () => {
        const input = el(ojo.dataset.ojo);
        const ver = input.type === 'password';
        input.type = ver ? 'text' : 'password';
        ojo.setAttribute('aria-pressed', String(ver));
        ojo.setAttribute('aria-label', ver ? 'Ocultar la contraseña' : 'Mostrar la contraseña');
        ojo.querySelector('.material-icons').textContent = ver ? 'visibility_off' : 'visibility';
    }));

    el('form-clave').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        if (btn.disabled) return;
        const d = datos();
        const fallo = (mensaje) => {
            el('clave-error').textContent = mensaje;
            el('clave-error').hidden = false;
        };
        const problema = validarCambioContrasena(d);
        if (problema) { fallo(problema); return; }
        btn.disabled = true;
        btn.querySelector('.btn__label').textContent = 'Guardando…';
        try {
            const r = await Casos.cambiarMiContrasena.ejecutar(d);
            await informar({
                titulo: 'Contraseña cambiada',
                parrafos: ['Desde ahora entre con su contraseña nueva, en la web y en la app del celular.',
                           textoSesionesCerradas(r.sesionesCerradas)],
            });
            navegar('menu');
        } catch (e) {
            // Si la sesión caducó, el router ya llevó al login y no hay dónde escribir.
            if (!el('clave-error')) return;
            btn.querySelector('.btn__label').textContent = 'Guardar contraseña';
            btn.disabled = false;
            fallo(e.message);
        }
    });
    el('actual').focus();
}
