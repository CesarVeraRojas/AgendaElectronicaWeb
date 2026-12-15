/**
 * alta-jardin.page.js — Soporte da de alta un jardín con su primer director (BL-74).
 *
 * Al terminar muestra lo que soporte tiene que entregar al director: el correo
 * con que entra, la contraseña inicial (sólo se ve aquí, una vez) y con qué
 * nombre subir el logo del jardín (BL-75).
 *
 * Desde el 2026-12-15 se elige si empieza en prueba (30 días, o los que se
 * digan, desde hoy o desde una fecha futura) o como cliente activo.
 */
import { Casos }       from '../../core/container.js';
import { navegar, EstadoRuta } from '../router/index.js';
import { NuevoJardin, TIPOS_DOCUMENTO_DIRECTOR, MIN_CONTRASENA_DIRECTOR, generarContrasena } from '../../domain/entities/Jardin.js';
import { DIAS_PRUEBA, MAX_DIAS_PRUEBA, vencimientoDe, fechaCompleta } from '../../domain/entities/EstadoJardin.js';
import { html, crudo } from '../components/html.js';
import { topBar, seccion, campoTexto, campoSelect, botonPrimario, botonSecundario } from '../components/ui.js';
import { avisoError }  from '../components/avisos.js';
import { hoyIso }      from '../components/formato.js';
import { franja }      from '../components/estadoJardin.js';

let hoy = null;          // el del servidor, si se viene de la lista
let enPrueba = true;

const seccionComoEmpieza = () => seccion('¿Cómo empieza?', html`
    <div class="selector-acudiente" role="group" aria-label="Cómo empieza el jardín">
        <button type="button" class="selector-acudiente__op selector-acudiente__op--activa" data-empieza="prueba" aria-pressed="true">
            <span class="material-icons">hourglass_top</span>En prueba</button>
        <button type="button" class="selector-acudiente__op" data-empieza="activo" aria-pressed="false">
            <span class="material-icons">verified</span>Cliente activo</button>
    </div>
    <div id="panel-prueba">
        <div class="dos-campos">
            ${crudo(campoTexto({ id: 'p-inicio', etiqueta: 'Empieza el', tipo: 'date', requerido: true, valor: hoy }))}
            ${crudo(campoTexto({ id: 'p-dias', etiqueta: 'Días de prueba', tipo: 'number', requerido: true, valor: DIAS_PRUEBA }))}
        </div>
        <div id="p-vence"></div>
    </div>`);

export function render() {
    hoy = EstadoRuta.hoy ?? hoyIso();
    enPrueba = true;
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Nuevo jardín', volverA: 'jardines' }))}
            <div class="page-content" id="contenido">
                ${crudo(seccion('El jardín', [
                    campoTexto({ id: 'j-nombre', etiqueta: 'Nombre del jardín', requerido: true, placeholder: 'Ej.: Jardín Infantil Arcoíris' }),
                    campoTexto({ id: 'j-direccion', etiqueta: 'Dirección' }),
                    campoTexto({ id: 'j-correo', etiqueta: 'Correo del jardín', tipo: 'email' }),
                ].join('')))}
                ${crudo(seccionComoEmpieza())}
                ${crudo(seccion('Su director o directora', [
                    campoTexto({ id: 'd-nombres', etiqueta: 'Nombres', requerido: true }),
                    campoTexto({ id: 'd-apellidos', etiqueta: 'Apellidos', requerido: true }),
                    campoSelect({ id: 'd-tipo', etiqueta: 'Tipo de documento', placeholder: '', valor: 'CC',
                                  opciones: TIPOS_DOCUMENTO_DIRECTOR.map(t => ({ valor: t.valor, etiqueta: t.etiqueta })) }),
                    campoTexto({ id: 'd-documento', etiqueta: 'Número de documento', requerido: true }),
                    campoTexto({ id: 'd-email', etiqueta: 'Correo (con este entra a AgendaKids)', tipo: 'email', requerido: true }),
                    campoTexto({ id: 'd-telefono', etiqueta: 'Teléfono', tipo: 'tel' }),
                    campoTexto({ id: 'd-password', etiqueta: `Contraseña inicial (mínimo ${MIN_CONTRASENA_DIRECTOR} caracteres)`, requerido: true, valor: generarContrasena() }),
                    '<p class="field__ayuda">Ya va una contraseña generada; puede cambiarla. Entréguela al director para su primer ingreso.</p>',
                ].join('')))}
                ${crudo(botonPrimario({ id: 'btn-crear', texto: 'Dar de alta', icono: 'add_business' }))}
            </div>
        </div>`;
}

const valor = (id) => document.getElementById(id).value;

function pintarVencimiento() {
    const fin = vencimientoDe(valor('p-inicio'), valor('p-dias'));
    document.getElementById('p-vence').innerHTML = fin
        ? franja({ tono: 'azul', icono: 'event', fuerte: `La prueba vence el ${fechaCompleta(fin)}.`,
                   texto: ' Le avisaremos en la lista de jardines 7 días antes. El jardín no se bloquea solo.' })
        : franja({ tono: 'naranja', icono: 'info', fuerte: '', texto: `Escriba la fecha de inicio y entre 1 y ${MAX_DIAS_PRUEBA} días.` });
}

export function init() {
    pintarVencimiento();
    ['p-inicio', 'p-dias'].forEach(id => document.getElementById(id).addEventListener('input', pintarVencimiento));
    document.querySelectorAll('[data-empieza]').forEach(b => b.addEventListener('click', () => {
        enPrueba = b.dataset.empieza === 'prueba';
        document.querySelectorAll('[data-empieza]').forEach(x => {
            x.classList.toggle('selector-acudiente__op--activa', x === b);
            x.setAttribute('aria-pressed', String(x === b));
        });
        document.getElementById('panel-prueba').hidden = !enPrueba;
    }));
    const btn = document.getElementById('btn-crear');
    btn.addEventListener('click', async () => {
        const nuevo = new NuevoJardin({
            nombre: valor('j-nombre'), direccion: valor('j-direccion'), correo: valor('j-correo'),
            director: {
                nombres: valor('d-nombres'), apellidos: valor('d-apellidos'), tipoDocumento: valor('d-tipo'),
                documento: valor('d-documento'), email: valor('d-email'), telefono: valor('d-telefono'),
                password: valor('d-password'),
            },
            prueba: enPrueba ? { inicio: valor('p-inicio'), fin: vencimientoDe(valor('p-inicio'), valor('p-dias')) } : null,
        });
        btn.disabled = true;
        btn.querySelector('.btn__label').textContent = 'Dando de alta…';
        try {
            const r = await Casos.administrarJardines.darDeAlta(nuevo, hoy);
            mostrarResumen(r, nuevo.director.password, nuevo.prueba);
        } catch (e) {
            avisoError(e.message);
            btn.disabled = false;
            btn.querySelector('.btn__label').textContent = 'Dar de alta';
        }
    });
}

/** Lo que soporte tiene que entregar. La contraseña no se vuelve a mostrar. */
function mostrarResumen(r, password, prueba) {
    document.getElementById('contenido').innerHTML = html`
        <section class="card card--section">
            <h2 class="card__title">Jardín creado: ${r.jardin.nombre}</h2>
            <div class="card__body">
                <p>Entregue estos datos al director para su primer ingreso:</p>
                <p class="jardin__dato"><span class="material-icons">person</span>${r.director.nombre}</p>
                <p class="jardin__dato"><span class="material-icons">mail</span>Correo: <strong>${r.director.email}</strong></p>
                <p class="jardin__dato"><span class="material-icons">key</span>Contraseña inicial: <strong>${password}</strong></p>
                ${crudo(prueba ? html`<p class="jardin__dato"><span class="material-icons">hourglass_top</span>Su prueba vence el ${fechaCompleta(prueba.fin)}.</p>` : '')}
                <p class="field__ayuda">La contraseña no se volverá a mostrar. Cópiela ahora.</p>
                <p class="jardin__dato jardin__dato--aviso"><span class="material-icons">image</span>Logo: súbalo como ${r.logoEsperado} en uploads/logos</p>
            </div>
        </section>
        ${crudo(botonSecundario({ id: 'btn-volver', texto: 'Volver a los jardines', icono: 'arrow_back', ancho: true }))}`;
    document.getElementById('btn-volver').addEventListener('click', () => navegar('jardines'));
}
