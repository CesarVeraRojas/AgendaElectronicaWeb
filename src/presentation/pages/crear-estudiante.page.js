/**
 * crear-estudiante.page.js — Alta completa de estudiante con acudientes.
 * Espejo de: CrearEstudianteActivity.kt + CrearEstudianteViewModel.kt
 *
 * Las listas de los desplegables se copian literalmente de la Activity de
 * Android (líneas 83-114), porque el backend valida contra esos mismos valores.
 * El segundo acudiente es opcional y sólo se envía si TODOS sus campos vienen
 * llenos: esa regla vive en la entidad Acudiente, no aquí.
 *
 * 2026-12-11 (pedido de la dirección): el niño ya no lleva dirección, teléfono
 * ni correo en el alta; en el acudiente la dirección es opcional y lo demás
 * obligatorio. Los datos que ya tenían los niños se corrigen en Actualizar Datos.
 *
 * 2026-12-14 (matricular hermanos, maquetas aprobadas): cada acudiente se
 * elige como **Nuevo** (el formulario de siempre) o **Ya registrado** (se busca
 * entre los acudientes del jardín y se vincula su cuenta de siempre). Si en
 * "Nuevo" se escribe un documento que ya es de una familia del jardín, aviso
 * naranja con "Usar su cuenta"; si es de otro jardín, aviso rojo (soporte).
 * Todo se guarda en una sola llamada, todo o nada (CrearEstudianteCompleto), y
 * al terminar un diálogo ofrece "Matricular otro" o "Ver su ficha".
 * Textos y reglas en domain/entities/Matricula.js.
 */
import { Casos }              from '../../core/container.js';
import { navegar }            from '../router/index.js';
import { Acudiente }          from '../../domain/entities/Estudiante.js';
import {
    MODO_NUEVO, MODO_REGISTRADO, PISTA_HERMANO, ETIQUETA_BUSCAR, AYUDA_BUSCAR, SIN_RESULTADOS,
    ESCRIBA_PARA_BUSCAR, NOTA_DESACTIVADA, AVISO_OTRO_JARDIN, MINIMO_BUSQUEDA, ERROR_MISMO_ACUDIENTE,
    buscarAcudientes, nombreCompleto, inicialesAcudiente, textoParentescoDocumento, textoContacto,
    textoHijos, notaVinculo, avisoDocumentoDelJardin, resumenMatricula, normalizar,
} from '../../domain/entities/Matricula.js';
import { html, esc, crudo }   from '../components/html.js';
import { topBar, seccion, campoTexto, campoSelect, botonPrimario } from '../components/ui.js';
import { avisoError }         from '../components/avisos.js';
import { abrirDialogo }       from '../components/dialogo.js';

// Listas idénticas a las de CrearEstudianteActivity.kt
const TIPOS_DOC_ESTUDIANTE = ['NUIP', 'TI'];
const GENEROS              = ['Masculino', 'Femenino', 'Otro'];
const TIPOS_DOC_ACUDIENTE  = ['CC', 'CE', 'PA', 'Cédula de Ciudadanía', 'Cédula de Extranjería', 'Pasaporte'];
const PARENTESCOS          = ['Papá', 'Mamá', 'Abuelo', 'Abuela', 'Tío', 'Tía', 'Otro'];

const PREFIJOS = ['a1', 'a2'];

/** Genera los 9 campos de un acudiente con prefijo (a1_ / a2_). Todos obligatorios menos la dirección. */
function camposAcudiente(prefijo) {
    return `
        ${campoSelect({ id: `${prefijo}_tipo_doc`, etiqueta: 'Tipo de Documento', opciones: TIPOS_DOC_ACUDIENTE, requerido: true })}
        ${campoTexto({ id: `${prefijo}_documento`, etiqueta: 'Número de Documento', requerido: true })}
        <div id="${prefijo}_aviso_doc" aria-live="polite"></div>
        ${campoTexto({ id: `${prefijo}_nombres`,   etiqueta: 'Nombres', requerido: true })}
        ${campoTexto({ id: `${prefijo}_apellidos`, etiqueta: 'Apellidos', requerido: true })}
        ${campoSelect({ id: `${prefijo}_parentesco`, etiqueta: 'Parentesco', opciones: PARENTESCOS, requerido: true })}
        ${campoTexto({ id: `${prefijo}_telefono`,  etiqueta: 'Teléfono', tipo: 'tel', requerido: true })}
        ${campoTexto({ id: `${prefijo}_direccion`, etiqueta: 'Dirección (opcional)' })}
        ${campoTexto({ id: `${prefijo}_email`,     etiqueta: 'Email', tipo: 'email', requerido: true })}
        ${campoTexto({ id: `${prefijo}_password`,  etiqueta: 'Contraseña', tipo: 'password', requerido: true })}`;
}

/** Los dos botones Nuevo / Ya registrado. */
function selector(prefijo) {
    return `
        <div class="selector-acudiente" role="radiogroup" aria-label="Tipo de acudiente">
            <button type="button" class="selector-acudiente__op selector-acudiente__op--activa" role="radio"
                    aria-checked="true" data-pref="${prefijo}" data-modo="${MODO_NUEVO}">
                <span class="material-icons">person_add</span>Nuevo</button>
            <button type="button" class="selector-acudiente__op" role="radio" aria-checked="false"
                    data-pref="${prefijo}" data-modo="${MODO_REGISTRADO}">
                <span class="material-icons">how_to_reg</span>Ya registrado</button>
        </div>`;
}

/** Una sección de acudiente: selector + panel Nuevo + panel Ya registrado. */
function seccionAcudiente(prefijo, extraNuevo = '') {
    return `
        ${selector(prefijo)}
        <div id="${prefijo}_panel_nuevo">
            <p class="hint hint--pista">${esc(PISTA_HERMANO).replace('Ya registrado', '<b>Ya registrado</b>')}</p>
            ${extraNuevo}
            ${camposAcudiente(prefijo)}
        </div>
        <div id="${prefijo}_panel_registrado" hidden>
            <div id="${prefijo}_buscador">
                ${campoTexto({ id: `${prefijo}_buscar`, etiqueta: ETIQUETA_BUSCAR, tipo: 'search' })}
                <p class="hint">${esc(AYUDA_BUSCAR)}</p>
                <div id="${prefijo}_resultados" class="acudientes-resultados" aria-live="polite"></div>
            </div>
            <div id="${prefijo}_elegido"></div>
        </div>`;
}

export function render() {
    return html`
        <div class="page">
            ${crudo(topBar({ titulo: 'Crear Estudiante', volverA: 'menu' }))}
            <div class="page-content">
                ${crudo(seccion('Datos del Estudiante', `
                    ${campoSelect({ id: 'e_tipo_doc', etiqueta: 'Tipo de Documento', opciones: TIPOS_DOC_ESTUDIANTE, requerido: true })}
                    ${campoTexto({ id: 'e_documento', etiqueta: 'Número de Documento', requerido: true })}
                    ${campoTexto({ id: 'e_nombres',   etiqueta: 'Nombres',   requerido: true })}
                    ${campoTexto({ id: 'e_apellidos', etiqueta: 'Apellidos', requerido: true })}
                    ${campoTexto({ id: 'e_fecha_nac', etiqueta: 'Fecha de Nacimiento', tipo: 'date', requerido: true })}
                    ${campoSelect({ id: 'e_genero',   etiqueta: 'Género', opciones: GENEROS, requerido: true })}
                    ${campoSelect({ id: 'e_grupo',    etiqueta: 'Grupo', opciones: [], placeholder: 'Cargando…', deshabilitado: true, requerido: true })}`))}

                <div id="a1_seccion">${crudo(seccion('Acudiente 1 (obligatorio)', seccionAcudiente('a1')))}</div>
                <div id="a2_seccion">${crudo(seccion('Acudiente 2 (opcional)', seccionAcudiente('a2',
                    '<p class="hint hint--pista">Sólo se registrará si completa todos los campos obligatorios (*) de esta sección.</p>')))}</div>

                ${crudo(botonPrimario({ id: 'btn-guardar', texto: 'Guardar Estudiante' }))}
            </div>
        </div>`;
}

const valor = (id) => document.getElementById(id)?.value ?? '';
const $ = (id) => document.getElementById(id);

function leerAcudiente(prefijo) {
    return new Acudiente({
        tipoDocumento: valor(`${prefijo}_tipo_doc`),
        documento:     valor(`${prefijo}_documento`),
        nombres:       valor(`${prefijo}_nombres`),
        apellidos:     valor(`${prefijo}_apellidos`),
        parentesco:    valor(`${prefijo}_parentesco`),
        telefono:      valor(`${prefijo}_telefono`),
        direccion:     valor(`${prefijo}_direccion`),
        email:         valor(`${prefijo}_email`),
        password:      valor(`${prefijo}_password`),
    });
}

// ── Estado de la pantalla ────────────────────────────────────────────────
let estado = null;          // { a1: {modo, elegido}, a2: {modo, elegido} }
let listaAcudientes = null; // promesa de la lista del jardín (se pide una vez)
let consultas = {};         // último documento consultado por sección (descarta respuestas viejas)

function estadoInicial() {
    estado = { a1: { modo: MODO_NUEVO, elegido: null }, a2: { modo: MODO_NUEVO, elegido: null } };
    consultas = {};
}

const otro = (prefijo) => (prefijo === 'a1' ? 'a2' : 'a1');

function cargarAcudientes() {
    if (!listaAcudientes) {
        listaAcudientes = Casos.acudientesDelJardin.listar().catch((e) => { listaAcudientes = null; throw e; });
    }
    return listaAcudientes;
}

// ── Pintar ───────────────────────────────────────────────────────────────

function pintarModo(prefijo) {
    const { modo } = estado[prefijo];
    document.querySelectorAll(`.selector-acudiente__op[data-pref="${prefijo}"]`).forEach((b) => {
        const activa = b.dataset.modo === modo;
        b.classList.toggle('selector-acudiente__op--activa', activa);
        b.setAttribute('aria-checked', String(activa));
    });
    $(`${prefijo}_panel_nuevo`).hidden = modo !== MODO_NUEVO;
    $(`${prefijo}_panel_registrado`).hidden = modo !== MODO_REGISTRADO;
    if (modo === MODO_REGISTRADO) pintarRegistrado(prefijo);
}

/** Tarjeta de un acudiente: en los resultados (con "Elegir") o ya elegido (con datos y "Cambiar"). */
function tarjetaAcudiente(a, { elegido = false } = {}) {
    const contacto = elegido ? textoContacto(a) : '';
    return html`
        <div class="acudiente-tarjeta${elegido ? ' acudiente-tarjeta--elegido' : ''}">
            <span class="acudiente-tarjeta__avatar" aria-hidden="true">${inicialesAcudiente(a)}</span>
            <div class="acudiente-tarjeta__datos">
                <strong>${nombreCompleto(a)}</strong>
                <span>${textoParentescoDocumento(a)}</span>
                ${contacto ? crudo(html`<span>${contacto}</span>`) : ''}
                <span class="acudiente-tarjeta__hijos">${textoHijos(a)}</span>
                ${a.activo === false ? crudo(html`<span class="acudiente-tarjeta__desactivada">${NOTA_DESACTIVADA}</span>`) : ''}
                ${elegido ? crudo(html`<button type="button" class="btn btn--outlined acudiente-tarjeta__cambiar" data-cambiar="1">Cambiar</button>`) : ''}
            </div>
            ${elegido ? '' : crudo(html`<button type="button" class="btn btn--primary acudiente-tarjeta__elegir" data-elegir="${a.id}">Elegir</button>`)}
        </div>`;
}

function pintarRegistrado(prefijo) {
    const { elegido } = estado[prefijo];
    $(`${prefijo}_buscador`).hidden = Boolean(elegido);
    if (elegido) {
        $(`${prefijo}_elegido`).innerHTML = tarjetaAcudiente(elegido, { elegido: true }) + html`
            <p class="nota-vinculo"><span class="material-icons">link</span>
               <span>${notaVinculo(elegido, valor('e_nombres'))}</span></p>`;
    } else {
        $(`${prefijo}_elegido`).innerHTML = '';
        pintarResultados(prefijo);
    }
}

async function pintarResultados(prefijo) {
    const caja = $(`${prefijo}_resultados`);
    const texto = valor(`${prefijo}_buscar`);
    if (normalizar(texto).replace(/\s/g, '').length < MINIMO_BUSQUEDA) {
        caja.innerHTML = texto.trim() ? html`<p class="hint">${ESCRIBA_PARA_BUSCAR}</p>` : '';
        return;
    }
    let lista;
    try {
        caja.innerHTML = html`<p class="hint">Buscando…</p>`;
        lista = await cargarAcudientes();
    } catch (e) {
        caja.innerHTML = html`<p class="hint hint--error">No se pudo cargar la lista de acudientes: ${e.message}</p>`;
        return;
    }
    if (valor(`${prefijo}_buscar`) !== texto) return;   // ya escribió otra cosa
    const excluir = estado[otro(prefijo)].modo === MODO_REGISTRADO && estado[otro(prefijo)].elegido
        ? [estado[otro(prefijo)].elegido.id] : [];
    const encontrados = buscarAcudientes(lista, texto, excluir);
    caja.innerHTML = encontrados.length
        ? encontrados.map(a => tarjetaAcudiente(a)).join('')
        : html`<p class="hint">${SIN_RESULTADOS}</p>`;
}

/** Aviso bajo el número de documento en "Nuevo": naranja (del jardín) o rojo (otro jardín). */
function pintarAvisoDocumento(prefijo, situacion) {
    const caja = $(`${prefijo}_aviso_doc`);
    if (!caja) return;
    if (situacion?.estado === 'jardin' && situacion.acudiente) {
        const t = avisoDocumentoDelJardin(situacion.acudiente);
        caja.innerHTML = html`
            <div class="aviso-doc aviso-doc--jardin" role="alert">
                <b>${t.titulo}</b>
                <p>${t.texto}</p>
                <div class="aviso-doc__botones">
                    <button type="button" class="btn btn--primary" data-usar="${prefijo}">${t.usar}</button>
                    <button type="button" class="btn btn--outlined" data-revisar="${prefijo}">${t.revisar}</button>
                </div>
            </div>`;
        caja._acudiente = situacion.acudiente;
    } else if (situacion?.estado === 'otro_jardin') {
        caja.innerHTML = html`
            <div class="aviso-doc aviso-doc--otro" role="alert">
                <span class="material-icons">lock</span>
                <div><b>${AVISO_OTRO_JARDIN.titulo}</b><p>${AVISO_OTRO_JARDIN.texto}</p></div>
            </div>`;
        caja._acudiente = null;
    } else {
        caja.innerHTML = '';
        caja._acudiente = null;
    }
}

// ── Acciones ─────────────────────────────────────────────────────────────

function cambiarModo(prefijo, modo) {
    estado[prefijo].modo = modo;
    pintarModo(prefijo);
    if (modo === MODO_REGISTRADO && !estado[prefijo].elegido) {
        cargarAcudientes().catch(() => {});   // que esté lista cuando escriba
        $(`${prefijo}_buscar`)?.focus();
    }
}

function elegir(prefijo, acudiente) {
    const delOtro = estado[otro(prefijo)];
    if (delOtro.modo === MODO_REGISTRADO && String(delOtro.elegido?.id) === String(acudiente.id)) {
        avisoError(ERROR_MISMO_ACUDIENTE);
        return;
    }
    estado[prefijo] = { modo: MODO_REGISTRADO, elegido: acudiente };
    pintarAvisoDocumento(prefijo, null);
    pintarModo(prefijo);
}

/** Consulta de quién es el documento escrito en "Nuevo" (al salir del campo o tras una pausa). */
async function revisarDocumento(prefijo) {
    const doc = valor(`${prefijo}_documento`).trim();
    consultas[prefijo] = doc;
    if (!doc) { pintarAvisoDocumento(prefijo, null); return; }
    try {
        const situacion = await Casos.acudientesDelJardin.situacionDe(doc);
        if (consultas[prefijo] !== doc) return;   // llegó tarde: ya escribió otro número
        pintarAvisoDocumento(prefijo, situacion);
    } catch {
        // Sin red o error: no se avisa aquí; el servidor lo dirá al guardar.
    }
}

function limpiarFormulario() {
    document.querySelectorAll('.page-content input').forEach(i => { i.value = ''; });
    document.querySelectorAll('.page-content select').forEach(s => { s.value = ''; });
    estadoInicial();
    listaAcudientes = null;   // la lista cambió: hay un niño (y quizá acudientes) más
    PREFIJOS.forEach((p) => { pintarAvisoDocumento(p, null); pintarModo(p); });
}

/** El servidor respondió 409 por un acudiente: se muestra el aviso en su sección. */
function mostrarErrorDeAcudiente(e) {
    const codigo = e?.datos?.codigo;
    const prefijo = `a${e?.datos?.numero ?? ''}`;
    if (!PREFIJOS.includes(prefijo) || !['acudiente_ya_registrado', 'acudiente_otro_jardin'].includes(codigo)) {
        return false;
    }
    estado[prefijo].modo = MODO_NUEVO;
    pintarModo(prefijo);
    pintarAvisoDocumento(prefijo, codigo === 'acudiente_ya_registrado'
        ? { estado: 'jardin', acudiente: e.acudiente } : { estado: 'otro_jardin' });
    $(`${prefijo}_aviso_doc`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
}

export async function init() {
    estadoInicial();
    listaAcudientes = null;
    const sesion   = Casos.obtenerSesion.ejecutar();
    const selGrupo = $('e_grupo');
    const btn      = $('btn-guardar');
    const pagina   = document.querySelector('.page-content');

    try {
        const grupos = await Casos.obtenerGruposDelUsuario.ejecutar(sesion);
        selGrupo.innerHTML = `<option value="">Seleccione un grupo…</option>` +
            grupos.map(g => `<option value="${esc(g.id)}">${esc(g.nombreGrupo)}</option>`).join('');
        selGrupo.disabled = false;
    } catch (e) {
        avisoError(e.message);
    }

    // Un solo oyente para los botones de las dos secciones.
    pagina.addEventListener('click', async (ev) => {
        const op = ev.target.closest('.selector-acudiente__op');
        if (op) { cambiarModo(op.dataset.pref, op.dataset.modo); return; }

        const seccionDe = (el) => (el.closest('#a2_seccion') ? 'a2' : 'a1');

        const elegirBtn = ev.target.closest('[data-elegir]');
        if (elegirBtn) {
            const prefijo = seccionDe(elegirBtn);
            const lista = await cargarAcudientes().catch(() => []);
            const a = lista.find(x => String(x.id) === elegirBtn.dataset.elegir);
            if (a) elegir(prefijo, a);
            return;
        }
        const cambiar = ev.target.closest('[data-cambiar]');
        if (cambiar) {
            const prefijo = seccionDe(cambiar);
            estado[prefijo].elegido = null;
            pintarModo(prefijo);
            $(`${prefijo}_buscar`)?.focus();
            return;
        }
        const usar = ev.target.closest('[data-usar]');
        if (usar) {
            const prefijo = usar.dataset.usar;
            const a = $(`${prefijo}_aviso_doc`)?._acudiente;
            if (a) elegir(prefijo, a);
            return;
        }
        const revisar = ev.target.closest('[data-revisar]');
        if (revisar) {
            const prefijo = revisar.dataset.revisar;
            pintarAvisoDocumento(prefijo, null);
            const campo = $(`${prefijo}_documento`);
            campo?.focus();
            campo?.select();
        }
    });

    let pausa = {};
    PREFIJOS.forEach((prefijo) => {
        $(`${prefijo}_buscar`).addEventListener('input', () => pintarResultados(prefijo));
        const doc = $(`${prefijo}_documento`);
        doc.addEventListener('input', () => {
            pintarAvisoDocumento(prefijo, null);
            clearTimeout(pausa[prefijo]);
            pausa[prefijo] = setTimeout(() => revisarDocumento(prefijo), 700);
        });
        doc.addEventListener('change', () => { clearTimeout(pausa[prefijo]); revisarDocumento(prefijo); });
    });
    // La nota "verá a Andrea y a Tomás" usa el nombre del niño: se actualiza al escribirlo.
    $('e_nombres').addEventListener('input', () => {
        PREFIJOS.forEach((p) => { if (estado[p].modo === MODO_REGISTRADO && estado[p].elegido) pintarRegistrado(p); });
    });

    const acudienteDe = (prefijo) => (estado[prefijo].modo === MODO_REGISTRADO
        ? (estado[prefijo].elegido ? { padreId: estado[prefijo].elegido.id } : null)
        : leerAcudiente(prefijo));

    btn.addEventListener('click', async () => {
        btn.disabled = true;
        const genero = valor('e_genero');
        const estudiante = {
            tipoDocumento:   valor('e_tipo_doc'),
            documento:       valor('e_documento'),
            nombres:         valor('e_nombres'),
            apellidos:       valor('e_apellidos'),
            fechaNacimiento: valor('e_fecha_nac'),
            genero,
        };
        try {
            const resultado = await Casos.crearEstudianteCompleto.ejecutar({
                sesion,
                estudiante,
                acudiente1: acudienteDe('a1'),
                acudiente2: acudienteDe('a2'),
                grupoId:    selGrupo.value,
            });
            limpiarFormulario();
            window.scrollTo({ top: 0 });
            const t = resumenMatricula(resultado, genero);
            const { valor: eleccion } = await abrirDialogo({
                titulo: t.titulo,
                parrafos: t.parrafos,
                botones: [{ texto: t.otro, valor: 'otro', clase: 'btn--outlined' },
                          { texto: t.ficha, valor: 'ficha', clase: 'btn--primary' }],
            });
            if (eleccion === 'ficha' && resultado.grupo) {
                navegar('ficha-estudiante', {
                    estudiante: { id: resultado.estudianteId, nombres: estudiante.nombres, apellidos: estudiante.apellidos },
                    grupo: resultado.grupo,
                });
            } else {
                $('e_tipo_doc')?.focus();
            }
        } catch (e) {
            if (e?.datos?.codigo === 'nino_retirado') {   // 2026-12-29: ya estuvo en el jardín
                const n = e.datos.estudiante;
                const { valor: ver } = await abrirDialogo({
                    titulo: `${n.nombres} ya estuvo en el jardín`,
                    parrafos: [e.message, 'Así no queda creado dos veces.'],
                    botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Ver su ficha', valor: 'si' }],
                });
                if (ver === 'si') navegar('ficha-retirado', { estudianteId: Number(n.id) });
                return;
            }
            mostrarErrorDeAcudiente(e);
            avisoError(e.message);
        } finally {
            btn.disabled = false;
        }
    });
}
