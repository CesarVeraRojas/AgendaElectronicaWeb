/**
 * estado-jardin.test.mjs — Pruebas y clientes (2026-12-15).
 * Se ejecuta con:  node tests/estado-jardin.test.mjs
 */
import * as E from '../src/domain/entities/EstadoJardin.js';
import { Jardin, NuevoJardin } from '../src/domain/entities/Jardin.js';
import { aJardines, aUsoDeJardin } from '../src/data/dto/mappers.js';
import { JardinRepositoryImpl } from '../src/data/repositories/JardinRepositoryImpl.js';
import { AdministrarJardines } from '../src/domain/usecases/AdministrarJardines.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const hoy = '2026-12-15';
const j = (o) => new Jardin({ id: 1, nombre: 'Arcoíris', ...o });
const prueba = (pruebaInicio, pruebaFin, o = {}) => j({ estado: 'prueba', pruebaInicio, pruebaFin, ...o });
const s = (x) => E.situacion(x, hoy);

console.log('\n── Fechas ──');
check('sumar cruza el año', E.sumarDias('2026-12-20', 15) === '2027-01-04');
check('y el 29 de febrero', E.sumarDias('2028-02-28', 1) === '2028-02-29');
check('25 ene + 30 = 24 feb', E.vencimientoDe('2027-01-25', '30') === '2027-02-24');
check('días entre', E.diasEntre(hoy, '2026-12-20') === 5 && E.diasEntre(hoy, '2026-12-12') === -3);
check('30 de febrero no es fecha', E.soloFecha('2027-02-30') === null);
check('breve y completa', E.fechaBreve('2026-12-20') === '20 dic 2026' && E.fechaCompleta('2027-01-04') === '4 de enero de 2027');
for (const d of ['', '0', '-3', '1.5', '366', 'x']) check(`"${d}" días no vale`, E.vencimientoDe(hoy, d) === null);

console.log('\n── La situación ──');
check('sin datos, activo y sin aviso', s(j({})).clave === 'activo' && s(j({})).aviso === null);
check('faltan 8: en prueba, sin urgencia', s(prueba('2026-11-23', '2026-12-23')).clave === 'prueba');
check('faltan 7: ya avisa', s(prueba('2026-11-22', '2026-12-22')).clave === 'pronto');
check('en 5 días', s(prueba('2026-11-20', '2026-12-20')).aviso.fuerte === 'La prueba vence en 5 días');
check('83 % transcurrido', s(prueba('2026-11-20', '2026-12-20')).avance === 83);
check('mañana', s(prueba('2026-11-16', '2026-12-16')).aviso.fuerte === 'La prueba vence mañana');
check('hoy todavía no está vencida', s(prueba('2026-11-15', hoy)).clave === 'pronto' && s(prueba('2026-11-15', hoy)).aviso.fuerte === 'La prueba vence hoy');
check('ayer', s(prueba('2026-11-14', '2026-12-14')).aviso.fuerte === 'La prueba venció ayer');
const v = s(prueba('2026-11-12', '2026-12-12'));
check('vencida hace 3 días, y dice que sigue entrando', v.clave === 'vencida' && v.aviso.fuerte === 'La prueba venció hace 3 días' && v.aviso.texto.includes('sigue entrando'));
check('programada', s(prueba('2027-01-25', '2027-02-24')).clave === 'programada' && s(prueba('2027-01-25', '2027-02-24')).aviso.texto === 'La prueba empieza el 25 ene 2027 y vence el 24 feb 2027.');
check('suspendido gana a la prueba vencida', s(prueba('2026-11-12', '2026-12-12', { estado: 'suspendido', suspendidoEn: '2026-12-01 09:00:00' })).aviso.fuerte === 'Suspendido desde el 1 dic 2026.');

console.log('\n── La lista ──');
const todos = [
    j({ nombre: 'Semillitas', estado: 'suspendido' }), j({ nombre: 'Mundo' }), j({ nombre: 'Ángeles' }),
    prueba('2027-01-25', '2027-02-24', { nombre: 'Casita' }), prueba('2026-11-20', '2026-12-20', { nombre: 'Arcoíris' }),
    prueba('2026-11-12', '2026-12-12', { nombre: 'Genios' }), prueba('2026-11-19', '2026-12-17', { nombre: 'Zeta' }),
];
check('lo urgente primero', E.ordenar(todos, hoy).map(x => x.nombre).join() === 'Genios,Zeta,Arcoíris,Casita,Ángeles,Mundo,Semillitas', E.ordenar(todos, hoy).map(x => x.nombre).join());
check('los filtros cuentan', E.FILTROS.map(f => E.filtrar(todos, f.id, hoy).length).join() === '7,3,4,2,1', E.FILTROS.map(f => E.filtrar(todos, f.id, hoy).length).join());

console.log('\n── La última actividad ──');
check('hoy', E.textoActividad('2026-12-15 07:40:10', hoy) === 'Última actividad: hoy, 7:40 a. m.');
check('ayer por la tarde', E.textoActividad('2026-12-14 17:12:00', hoy) === 'Última actividad: ayer, 5:12 p. m.');
check('medianoche y mediodía', E.textoActividad('2026-12-15 00:05:00', hoy).endsWith('12:05 a. m.') && E.textoActividad('2026-12-15 12:05:00', hoy).endsWith('12:05 p. m.'));
check('antes', E.textoActividad('2026-11-30 10:00:00', hoy) === 'Última actividad: el 30 nov 2026');
check('nunca', E.textoActividad(null, hoy) === 'Nadie ha entrado todavía');

console.log('\n── Más días ──');
check('se suman al vencimiento', E.nuevoVencimiento('2026-12-20', 15, hoy) === '2027-01-04');
check('si ya venció, desde hoy', E.nuevoVencimiento('2026-11-01', 7, hoy) === '2026-12-22');
check('sin vencimiento, desde hoy', E.nuevoVencimiento(null, 30, hoy) === '2027-01-14');
check('bien', E.validarPrueba('2026-11-20', '2027-01-04', hoy) === null);
check('en el pasado', E.validarPrueba('2026-11-20', '2026-12-14', hoy) === 'La fecha de vencimiento ya pasó.');
check('al revés', E.validarPrueba('2027-01-20', '2027-01-20', hoy) === 'La prueba debe vencer después del día en que empieza.');
check('vacía', E.validarPrueba('2026-11-20', '', hoy) === 'Las fechas de la prueba no son válidas.' && E.validarPrueba(hoy, null, hoy) !== null);
check('más de un año', E.validarPrueba(hoy, '2027-12-16', hoy) === 'La prueba no puede durar más de 365 días.');
check('suspender, con singulares', E.consecuenciasDeSuspender(j({ profesionales: 1, familias: 50 }))[0] === 'La dirección, 1 profesional y 50 acudientes no podrán entrar, ni en la web ni en la app.');

console.log('\n── Lo que va y viene ──');
const fila = { id: '3', nombre: 'X', estado: 'prueba', prueba_inicio: '2026-11-20', prueba_fin: '2026-12-20', nota: 'n', ultima_actividad: '2026-12-15 08:00:00' };
const m = aJardines({ jardines: [fila] })[0];
check('el estado llega', m.estado === 'prueba' && m.pruebaFin === '2026-12-20' && m.nota === 'n' && m.ultimaActividad !== null);
check('el servidor anterior: activo', aJardines({ jardines: [{ id: 1, nombre: 'X' }] })[0].estado === 'activo');
check('uso roto: ceros', aUsoDeJardin(null).fotos === 0 && aUsoDeJardin({ uso: { acudientes: '5' } }).acudientes === 5);
const enviados = [];
const api = { getJardines: async () => ({ jardines: [fila], hoy, hay_estados: true }), estadoJardin: async (c) => enviados.push(c),
              altaJardin: async (c) => { enviados.push(c); return {}; } };
const caso = new AdministrarJardines({ jardinRepository: new JardinRepositoryImpl({ apiDataSource: api }) });
check('ver uno', (await caso.ver(3)).jardin.nombre === 'X' && (await caso.ver(3)).hoy === hoy && await caso.ver(9) === null);
await caso.ponerEnPrueba(3, { inicio: '2026-11-20', fin: '2027-01-04' }, hoy);
await caso.suspender(3, '  No siguió '); await caso.activar(3); await caso.guardarNota(3, ' a ');
check('lo que se envía', JSON.stringify(enviados) === JSON.stringify([
    { id: 3, accion: 'prueba', inicio: '2026-11-20', fin: '2027-01-04' }, { id: 3, accion: 'suspender', motivo: 'No siguió' },
    { id: 3, accion: 'activar' }, { id: 3, accion: 'nota', nota: 'a' }]), JSON.stringify(enviados));
let error = null; enviados.length = 0;
try { await caso.ponerEnPrueba(3, { inicio: hoy, fin: '' }, hoy); } catch (e) { error = e; }
check('con mala fecha no se envía', error instanceof ValidationError && enviados.length === 0);
const nuevo = (p) => new NuevoJardin({ nombre: 'N', prueba: p, director: { nombres: 'P', apellidos: 'G', tipoDocumento: 'CC', documento: '1', email: 'p@a.co', telefono: '', password: '12345678' } });
await caso.darDeAlta(nuevo({ inicio: hoy, fin: '2027-01-14' }), hoy); await caso.darDeAlta(nuevo(null), hoy);
check('alta en prueba y alta activa', enviados[0].prueba.fin === '2027-01-14' && !('prueba' in enviados[1]));
error = null; try { await caso.darDeAlta(nuevo({ inicio: hoy, fin: null }), hoy); } catch (e) { error = e; }
check('alta con días mal escritos: se dice', error instanceof ValidationError && enviados.length === 2);

console.log(`\n════════════════════\nResultado: ${ok} pasan, ${fail} fallan`);
process.exit(fail ? 1 : 0);
