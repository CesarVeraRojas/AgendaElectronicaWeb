/**
 * soporte-fase4.test.mjs — Espacio del hosting y avisos a los jardines
 * (2026-12-29).  node tests/soporte-fase4.test.mjs
 */
import { readFileSync } from 'node:fs';
import { PARTES, PARTES_JARDIN, tamano, porcentaje, textoCrecimiento, avisoDePocoEspacio, textoMedido, textoCrecioJardin } from '../src/domain/entities/Espacio.js';
import { AvisoGeneral, textoSugerido, comoSeVe, avisosPorMostrar, claveDeAviso, aQuienesLlega, paraQuien, estadoDeAviso, textoAlcance,
         validarAviso, repetirAviso, seQuitaSolo } from '../src/domain/entities/AvisoGeneral.js';
import { Novedad } from '../src/domain/entities/Novedad.js';
import { aEspacio, aAvisosGenerales } from '../src/data/dto/mappers.js';
import { AdministrarAvisos } from '../src/domain/usecases/AdministrarAvisos.js';
import { VerAvisosDelMenu } from '../src/domain/usecases/VerAvisosDelMenu.js';
import { AvisoGeneralRepositoryImpl } from '../src/data/repositories/AvisoGeneralRepositoryImpl.js';
import { franjaAviso } from '../src/presentation/components/avisoGeneral.js';
import { barraEspacio } from '../src/presentation/components/barraEspacio.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, a, b) => check(n, JSON.stringify(a) === JSON.stringify(b), `→ ${JSON.stringify(a)}`);
const falla = async (f) => { try { await f(); return null; } catch (e) { return e; } };
const MB = 1024 * 1024, GB = 1024 * MB;

console.log('\n── Tamaños ──');
eq('como se leen', [0, 100, MB, 320 * MB, 1023.4 * MB, 1023.7 * MB, 2.3 * GB, 10004 * MB].map(tamano),
   ['0 MB', 'menos de 1 MB', '1 MB', '320 MB', '1023 MB', '1,00 GB', '2,30 GB', '9,77 GB']);
eq('porcentajes', [porcentaje(42, 100), porcentaje(1, 1000), porcentaje(0, 100), porcentaje(5, 0)], ['42 %', 'menos del 1 %', '0 %', '0 %']);

console.log('\n── Crecimiento y poco espacio ──');
const e = (x) => ({ hoy: '2026-12-29', medidoEn: '2026-12-29 08:10:00', plan: 100 * GB, total: 50 * GB, avisoPorcentaje: 80, nuevos: 320 * MB, copiasFotos: 0, meses: 17, ...x });
eq('normal', textoCrecimiento(e()).texto, 'En los últimos 30 días creció 320 MB. A este ritmo queda espacio para unos 17 meses.');
check('con copias, lo dice', textoCrecimiento(e({ copiasFotos: 4 })).texto.includes('A este ritmo, contando las copias de seguridad, queda espacio'));
check('sin crecer', textoCrecimiento(e({ meses: null })).texto === 'En los últimos 30 días casi no creció.');
check('un mes; menos de un mes; años', textoCrecimiento(e({ meses: 1 })).texto.endsWith('para un mes más.') && textoCrecimiento(e({ meses: 0 })).texto.endsWith('se llena en menos de un mes.') && textoCrecimiento(e({ meses: 400 })).texto.endsWith('más de 3 años.'));
eq('se pone naranja con menos de 4 meses', [3, 4].map(m => textoCrecimiento(e({ meses: m })).tono), ['naranja', 'azul']);
check('al 79 % no avisa', avisoDePocoEspacio(e({ total: 79.9 * GB })) === null);
const poco = avisoDePocoEspacio(e({ total: 82 * GB, meses: 4 }));
eq('al 82 %', [poco.tono, poco.fuerte + poco.texto], ['naranja', 'El hosting está al 82 % de su espacio. A este ritmo se llena en unos 4 meses. Toque Espacio para ver qué ocupa más.']);
check('al 95 %, rojo; sin ritmo, sin plazo', avisoDePocoEspacio(e({ total: 95 * GB, meses: null })).tono === 'roja' && avisoDePocoEspacio(e({ total: 95 * GB, meses: null })).texto === ' Toque Espacio para ver qué ocupa más.');
eq('cuándo se midió', [e(), e({ medidoEn: '2026-12-28 20:05:00' }), e({ medidoEn: '2026-12-20 00:05:00' })].map(textoMedido), ['Medido hoy a las 8:10 a. m.', 'Medido ayer a las 8:05 p. m.', 'Medido el 20 dic 2026 a las 12:05 a. m.']);
eq('por jardín', [textoCrecioJardin({ nuevos: 95 * MB }), textoCrecioJardin({ nuevos: 0 })], ['Creció 95 MB en 30 días', 'No creció en 30 días']);
const m = aEspacio({ espacio: { hoy: '2026-12-29', medido_en: 'x', completa: true, plan: '100', total: 7, aviso_porcentaje: 80, partes: { fotos: 1, videos: 2, adjuntos: 1, copias: 2, otros: 1 },
    nuevos: 3, copias_fotos: 2, meses: null, sin_dueno: 1, jardines: [{ id: '1', nombre: 'A', total: 3, fotos: 1, videos: 1, adjuntos: 1, nuevos: 0 }] } });
check('el mapeo', m.plan === 100 && m.meses === null && m.partes.copias === 2 && m.jardines[0].id === 1 && m.copiasFotos === 2 && aEspacio(null).jardines.length === 0);
const barra = barraEspacio(PARTES_JARDIN, { fotos: 50, videos: 0, adjuntos: 25 }, 100);
check('la barra: sin trozo para lo que no ocupa, pero sí en la leyenda', barra.includes('width:50.00%') && barra.includes('width:25.00%') && !barra.includes('barra__trozo barra__trozo--videos') && barra.includes('Videos'));
const phpEspacio = readFileSync(new URL('../../../archivos APP/espacio_comun.php', import.meta.url), 'utf8');
check('las partes son las del servidor', PARTES.every(p => phpEspacio.includes(`'${p.clave}'`)));

console.log('\n── El texto que se escribe solo ──');
const T = '2026-12-30T20:00', U = '2026-12-30T22:00';
eq('el mismo día', textoSugerido('mantenimiento', T, U).mensaje, 'El miércoles 30 de diciembre, de 8:00 p. m. a 10:00 p. m., AgendaKids puede no abrir. Estamos mejorando el servicio. No se pierde nada de lo guardado.');
check('de un día a otro', textoSugerido('mantenimiento', T, '2026-12-31T02:00').mensaje.startsWith('Desde el miércoles 30 de diciembre a las 8:00 p. m. hasta el jueves 31 de diciembre a las 2:00 a. m., AgendaKids'));
check('sin fechas todavía no inventa', textoSugerido('mantenimiento', T, '').mensaje === '' && textoSugerido('novedad', T, U).titulo === '');

console.log('\n── Cómo se ve en el menú ──');
const av = (x) => new AvisoGeneral({ id: 1, titulo: 'Mantenimiento programado', mensaje: 'M', empieza: '2026-12-30 20:00:00', termina: '2026-12-30 22:00:00', version: 'v1', ...x });
eq('antes', comoSeVe(av(), '2026-12-29 10:00:00'), { tono: 'azul', icono: 'build', titulo: 'Mantenimiento programado', texto: 'M', sePuedeCerrar: true });
const durante = comoSeVe(av({ enCurso: true }), '2026-12-30 20:30:00');
check('durante', durante.titulo === 'Estamos en mantenimiento' && durante.texto === 'Hasta las 10:00 p. m. de hoy algunas cosas pueden fallar. Si algo no se guarda, inténtelo más tarde.' && !durante.sePuedeCerrar && durante.tono === 'naranja');
check('durante, si termina otro día', comoSeVe(av({ enCurso: true, termina: '2026-12-31 02:00:00' }), '2026-12-30 20:30:00').texto.startsWith('Hasta el jueves 31 de diciembre a las 2:00 a. m. algunas'));
check('un problema no se puede cerrar; una novedad sí', !comoSeVe(av({ tipo: 'problema', enCurso: true }), '').sePuedeCerrar && comoSeVe(av({ tipo: 'novedad', enCurso: true }), '').sePuedeCerrar);
const varios = [av(), av({ id: 2, tipo: 'novedad' }), av({ id: 3, tipo: 'problema' })];
eq('primero lo que pasa ahora', avisosPorMostrar(varios, '').map(a => a.id), [3, 1, 2]);
eq('lo cerrado no vuelve, salvo el problema', avisosPorMostrar(varios, '', ['1:v1', '3:v1']).map(a => a.id), [3, 2]);
eq('cerrado antes, vuelve cuando empieza', avisosPorMostrar([av({ enCurso: true })], '2026-12-30 20:30:00', ['1:v1']).length, 1);
eq('si soporte lo corrige, vuelve', avisosPorMostrar([av({ version: 'v2' })], '', ['1:v1']).length, 1);
const x = franjaAviso(comoSeVe(av({ titulo: '<img onerror=1>', mensaje: '<b>x' }), ''), { id: 1 });
check('escapado', !x.includes('<img') && !x.includes('<b>x') && x.includes('Entendido'));

console.log('\n── La lista de soporte ──');
eq('a quiénes', [av(), av({ profesionales: false }), av({ direccion: false, familias: false })].map(aQuienesLlega), ['Dirección, profesionales y familias', 'Dirección y familias', 'Profesionales']);
eq('para quién', [paraQuien(av()), paraQuien(av({ colegioId: 3, jardin: 'Arcoíris' }))], ['Todos los jardines · Dirección, profesionales y familias', 'Arcoíris · Dirección, profesionales y familias']);
eq('mostrándose', estadoDeAviso(av()), { clave: 'prueba', etiqueta: 'Se está mostrando', cuando: 'Se quita solo el 30 de diciembre a las 10:00 p. m.' });
eq('terminado', estadoDeAviso(av({ vigente: false, creadoEn: '2026-12-28 09:00:00' })).cuando, 'Se mostró del 28 dic 2026 al 30 dic 2026.');
eq('quitado el mismo día', [estadoDeAviso(av({ vigente: false, creadoEn: '2026-12-28 09:00:00', quitadoEn: '2026-12-28 10:00:00' }))].map(s => [s.etiqueta, s.cuando])[0], ['Quitado', 'Se mostró el 28 dic 2026.']);
const solo = av({ mensaje: textoSugerido('mantenimiento', T, U).mensaje });
check('usar de nuevo: el texto con fechas viejas se quita', repetirAviso(solo).mensaje === '' && repetirAviso(solo).id === null && repetirAviso(solo).termina === '');
check('pero el escrito a mano se queda', repetirAviso(av({ mensaje: 'Mío' })).mensaje === 'Mío');
eq('alcance', [textoAlcance({ directores: 3, profesionales: 9, acudientes: 87 }), textoAlcance({ directores: 1, profesionales: 0, acudientes: 1 }), textoAlcance({ directores: 0, profesionales: 0, acudientes: 1 }), textoAlcance({ directores: 0, profesionales: 0, acudientes: 0 })],
   ['3 directores, 9 profesionales y 87 acudientes', '1 director y 1 acudiente', '1 acudiente', null]);
eq('se quita solo', seQuitaSolo(U), 'se quita solo el 30 de diciembre a las 10:00 p. m.');

console.log('\n── Las reglas, iguales a las del servidor ──');
const php = readFileSync(new URL('../../../archivos APP/soporte_avisos.php', import.meta.url), 'utf8').replaceAll('" . MAX_TITULO_AVISO . "', '80').replaceAll('" . MAX_MENSAJE_AVISO . "', '400').replaceAll('" . MAX_DIAS_AVISO . "', '90');
const A = '2026-12-29 10:00:00';
check('sirve', validarAviso(av(), A) === null && validarAviso(av({ tipo: 'novedad', empieza: '' }), A) === null);
for (const [n, cambio, texto] of [
    ['sin fecha', { termina: '' }, 'Escriba la fecha y la hora completas.'], ['ya pasó', { empieza: '2026-12-01T10:00', termina: '2026-12-29T10:00' }, 'La hora de terminar ya pasó.'],
    ['al revés', { empieza: '2026-12-30T22:00' }, 'Debe terminar después de empezar.'], ['muy largo', { termina: '2027-12-30T22:00' }, 'Un aviso no puede durar más de 90 días.'],
    ['sin título', { titulo: ' ' }, 'Escriba un título de hasta 80 caracteres.'], ['mensaje largo', { mensaje: 'ñ'.repeat(401) }, 'Escriba un mensaje de hasta 400 caracteres.'],
    ['para nadie', { direccion: false, profesionales: false, familias: false }, 'Elija al menos a quién le llega.']]) {
    const r = validarAviso(av(cambio), A);
    check(n, r === texto && php.includes(texto), `→ ${r}`);
}

console.log('\n── Los casos de uso ──');
const llamadas = []; const guardado = {};
const storage = { leer: k => guardado[k] ?? null, escribir: (k, v) => { guardado[k] = v; } };
const api = { async getAlcanceDeAviso(f) { llamadas.push(f); return { alcance: { directores: '2' } }; }, async cambiarAvisoDeSoporte(c) { llamadas.push(c); return { message: 'Aviso publicado.' }; },
    async getAvisosGenerales() { return { ahora: A, avisos: [{ id: '1', tipo: 'novedad', titulo: 'N', mensaje: 'M', termina: U, en_curso: true, version: 'v1' }] }; } };
const repo = new AvisoGeneralRepositoryImpl({ apiDataSource: api, localStorageDataSource: storage });
const casos = new AdministrarAvisos({ avisoGeneralRepository: repo });
check('si algo no sirve, no se pregunta nada', await falla(() => casos.preparar(av({ titulo: '' }), null)) instanceof ValidationError && !llamadas.length);
eq('el alcance', await casos.preparar(av({ colegioId: 3, familias: false }), null), { directores: 2, profesionales: 0, acudientes: 0, jardines: 0 });
eq('lo que se pregunta', llamadas[0], { colegio_id: 3, direccion: 1, profesionales: 1, familias: 0 });
await casos.publicar(av({ id: null, titulo: ' T ' }));
check('publicar uno nuevo no manda id', !('id' in llamadas[1]) && llamadas[1].titulo === 'T' && llamadas[1].al_celular === true && llamadas[1].colegio_id === null);
await casos.quitar(av()); eq('quitar', llamadas[2], { accion: 'quitar', id: 1 });
let quien = { userType: 'padre', userId: 7 };
const menu = new VerAvisosDelMenu({ avisoGeneralRepository: repo, sesionRepository: { obtener: () => quien } });
const uno = (await menu.ejecutar()).avisos[0];
menu.cerrar(uno);
check('"Entendido" se recuerda', (await menu.ejecutar()).avisos.length === 0 && claveDeAviso(uno) === '1:v1');
quien = { userType: 'padre', userId: 77 };
check('pero no a otra persona en el mismo computador', (await menu.ejecutar()).avisos.length === 1);
check('el mapeo aguanta una respuesta vacía', aAvisosGenerales(null).avisos.length === 0);
check('el aviso al celular o navegador lleva al menú', new Novedad({ tipo: 'aviso' }).rutaDestino() === 'menu' && new Novedad({ tipo: 'aviso' }).icono() === 'campaign');

console.log(`\nResultado: ${ok} pasan, ${fail} fallan`);
process.exit(fail ? 1 : 0);
