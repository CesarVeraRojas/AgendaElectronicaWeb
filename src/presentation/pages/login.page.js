/**
 * login.page.js — Pantalla de inicio de sesión.
 * Espejo de: ui/login/LoginScreen.kt + LoginViewModel.kt
 *
 * Estados de LoginUiState replicados: Idle / Loading / Error / Success.
 * La pantalla no sabe nada de la red: delega en el caso de uso IniciarSesion.
 */
import { Casos }      from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { campoTexto, botonPrimario } from '../components/ui.js';

export function render() {
    return `
        <div class="login-page">
            <div class="login-card">
                <img class="login-logo" src="assets/agenda_kids.jpeg" alt="Happy Children" />
                <h1 class="login-title">¡Bienvenido!</h1>

                <form id="form-login" class="login-form" novalidate>
                    ${campoTexto({ id: 'email',    etiqueta: 'Correo electrónico', tipo: 'email',    requerido: true, placeholder: 'usuario@correo.com' })}
                    ${campoTexto({ id: 'password', etiqueta: 'Contraseña',         tipo: 'password', requerido: true, placeholder: '••••••••' })}
                    <div id="login-error" class="alert alert--error" role="alert" hidden></div>
                    ${botonPrimario({ id: 'btn-login', texto: 'Iniciar Sesión' })}
                </form>
            </div>
        </div>`;
}

export function init() {
    const form  = document.getElementById('form-login');
    const boton = document.getElementById('btn-login');
    const error = document.getElementById('login-error');
    const email = document.getElementById('email');
    const clave = document.getElementById('password');

    // Se llega aquí expulsado por un token que el servidor ya no acepta (BL-59).
    // Sin decirlo, volver de golpe al login parece un fallo de la aplicación.
    if (EstadoRuta.sesionCaducada) {
        error.textContent = 'Su sesión ha caducado. Inicie sesión de nuevo.';
        error.hidden = false;
    }

    // 5 contraseñas equivocadas: hay que esperar (2026-12-28). El botón vuelve
    // al cambiar el correo (puede ser otra persona) o al cumplirse el tiempo.
    let enPausa = false;
    let correoEnPausa = '';
    let reloj = null;
    const terminarPausa = () => {
        clearTimeout(reloj);
        enPausa = false;
        boton.disabled = false;
        error.hidden = true;
    };
    email.addEventListener('input', () => { if (enPausa && email.value.trim() !== correoEnPausa) terminarPausa(); });

    const cargando = (activo) => {
        boton.disabled = activo || enPausa;
        boton.classList.toggle('btn--loading', activo);
        boton.querySelector('.btn__label').textContent = activo ? 'Ingresando…' : 'Iniciar Sesión';
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (boton.disabled) return;
        error.hidden = true;
        cargando(true);

        try {
            await Casos.iniciarSesion.ejecutar(email.value, clave.value);
            navegar('menu');
        } catch (err) {
            if (err.datos?.bloqueado) {
                enPausa = true;
                correoEnPausa = email.value.trim();
                clearTimeout(reloj);
                reloj = setTimeout(terminarPausa, Number(err.datos.minutos || 1) * 60000);
            }
            error.textContent = err.message;
            error.hidden = false;
        } finally {
            cargando(false);
        }
    });

    email.focus();
}
