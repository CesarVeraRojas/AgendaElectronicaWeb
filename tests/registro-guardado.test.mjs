/**
 * registro-guardado.test.mjs — Abrir la agenda y la asistencia ya guardadas
 * (2026-12-12): quién guardó y cuándo, la lista con lo registrado y los textos.
 *
 * Se ejecuta con:  node tests/registro-guardado.test.mjs
 */
import { textoGuardada, horaLegible, avisoAgendaGuardada, avisoAgendaNueva, confirmacionSinGuardar,
         listaConRegistros, avisoAsistencia, BOTON_GUARDAR_CAMBIOS } from '../src/domain/entities/RegistroGuardado.js';
import { aAgendaDiaria, aAsistenciaDelDia } from '../src/data/dto/mappers.js';
import { AsistenciaRepositoryImpl } from '../src/data/repositories/AsistenciaRepositoryImpl.js';
import { AbrirRegistroDelDia } from '../src/domain/usecases/AbrirRegistroDelDia.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, real, esperado) => check(n, JSON.stringify(real) === JSON.stringify(esperado),
                                        `→ ${JSON.stringify(real)} (esperado ${JSON.stringify(esperado)})`);
const lanza = async (f) => { try { await f(); return null; } catch (e) { return e; } };
const HOY = '2026-12-12';

console.log('\n── La hora, en palabras');
eq('tarde', horaLegible('15', '15'), '3:15 p. m.');
eq('mañana', horaLegible('08', '05'), '8:05 a. m.');
eq('medianoche', horaLegible('00', '30'), '12:30 a. m.');
eq('mediodía exacto', horaLegible('12', '00'), '12:00 m.');
eq('después de mediodía', horaLegible('12', '40'), '12:40 p. m.');

console.log('\n── "Guardada … por …"');
eq('hoy, con autor', textoGuardada({ en: '2026-12-12T15:15:00-05:00', por: 'Marta Ríos' }, HOY), 'Guardada hoy a las 3:15 p. m. por Marta Ríos');
eq('ayer', textoGuardada({ en: '2026-12-11T09:00:00-05:00', por: 'Marta Ríos' }, HOY), 'Guardada ayer a las 9:00 a. m. por Marta Ríos');
eq('ayer cruzando el mes', textoGuardada({ en: '2026-11-30T09:00:00-05:00' }, '2026-12-01'), 'Guardada ayer a las 9:00 a. m.');
eq('otro día', textoGuardada({ en: '2026-12-10T16:20:00-05:00', por: 'Carlos Vera (dirección)' }, HOY), 'Guardada el 10 de diciembre a las 4:20 p. m. por Carlos Vera (dirección)');
eq('otro año: lo dice', textoGuardada({ en: '2025-12-10T16:20:00-05:00' }, HOY), 'Guardada el 10 de diciembre de 2025 a las 4:20 p. m.');
eq('la hora del texto manda, no la zona del equipo', textoGuardada({ en: '2026-12-12T21:30:00-05:00' }, HOY), 'Guardada hoy a las 9:30 p. m.');
eq('sin autor conocido: sólo la hora', textoGuardada({ en: '2026-12-12T08:00:00-05:00', por: null }, HOY), 'Guardada hoy a las 8:00 a. m.');
eq('sin hora', textoGuardada({ en: null, por: 'Marta Ríos' }, HOY), 'Guardada por Marta Ríos');
eq('sin nada', textoGuardada({}, HOY), 'Ya está guardada');

console.log('\n── Agenda Diaria');
const ana = { id: 100, nombres: 'Ana Sofía', apellidos: 'Ruiz' };
const ag = aAgendaDiaria({ estudiante_id: 100, fecha: HOY, comentarios_del_dia: 'x', autor_nombre: 'Marta Ríos', guardada_en: '2026-12-12T15:15:00-05:00' });
eq('el mapeo trae quién y cuándo', [ag.autorNombre, ag.guardadaEn], ['Marta Ríos', '2026-12-12T15:15:00-05:00']);
eq('respuesta vieja sin esos campos: null', [aAgendaDiaria({ estudiante_id: 1, fecha: HOY }).autorNombre, aAgendaDiaria({ estudiante_id: 1, fecha: HOY }).guardadaEn], [null, null]);
const av = avisoAgendaGuardada(ana, ag, HOY);
eq('franja verde: título con el primer nombre', av.titulo, 'Ana ya tiene la agenda de este día');
check('franja verde: quién y cuándo, y qué hacer', av.texto.startsWith('Guardada hoy a las 3:15 p. m. por Marta Ríos. ') && av.texto.includes(BOTON_GUARDAR_CAMBIOS), av.texto);
eq('franja gris', avisoAgendaNueva(ana), { titulo: 'Agenda nueva', texto: 'Ana todavía no tiene la agenda de este día. El formulario empieza vacío.' });
const c = confirmacionSinGuardar(ana);
eq('pregunta antes de perder cambios', [c.titulo, c.aceptar, c.cancelar], ['Hay cambios sin guardar', 'Seguir sin guardar', 'Volver a Ana']);

console.log('\n── Asistencia: la lista con lo registrado');
const ninos = [{ id: 1, nombres: 'Ana' }, { id: 2, nombres: 'Beto' }, { id: 3, nombres: 'Ceci' }];
eq('día nuevo: todos en ASISTIO y ninguno "sin registrar"', listaConRegistros(ninos, []).map(i => [i.estado, i.sinRegistrar]),
   [['ASISTIO', false], ['ASISTIO', false], ['ASISTIO', false]]);
const l = listaConRegistros(ninos, [{ estudianteId: 1, estado: 'AUSENTE' }, { estudianteId: 2, estado: 'tarde' }]);
eq('cada uno como quedó; el que falta, ASISTIO y "sin registrar"', l.map(i => [i.estado, i.sinRegistrar]),
   [['AUSENTE', false], ['TARDE', false], ['ASISTIO', true]]);
check('conserva al niño', l[0].estudiante === ninos[0]);

const g = { en: '2026-12-12T08:40:00-05:00', por: 'Marta Ríos' };
const a1 = avisoAsistencia(l, g, HOY, 'Rojo');
eq('ya registrada: verde', [a1.tipo, a1.titulo], ['guardada', 'La asistencia de este día ya está registrada']);
check('dice cuántos, quién, cuándo y cuántos faltan', a1.texto.startsWith('2 de 3 niños. Guardada hoy a las 8:40 a. m. por Marta Ríos.') && a1.texto.includes('Un niño aparece como Sin registrar'), a1.texto);
const todos = listaConRegistros(ninos, ninos.map(n => ({ estudianteId: n.id, estado: 'ASISTIO' })));
check('todos registrados: "Los 3 niños", sin "Sin registrar"', avisoAsistencia(todos, g, HOY).texto.startsWith('Los 3 niños. ') && !avisoAsistencia(todos, g, HOY).texto.includes('Sin registrar'));
const nueva = avisoAsistencia(listaConRegistros(ninos, []), null, HOY, 'Rojo');
eq('día nuevo: gris', [nueva.tipo, nueva.titulo], ['nueva', 'Lista nueva']);
check('nombra el grupo', nueva.texto.includes('de Rojo'), nueva.texto);

console.log('\n── Asistencia: datos');
eq('el mapeo', aAsistenciaDelDia({ success: true, registros: [{ estudiante_id: '5', estado: 'tarde' }], guardada: { en: 'x', por: null } }),
   { registros: [{ estudianteId: 5, estado: 'TARDE' }], guardada: { en: 'x', por: null } });
eq('sin registros', aAsistenciaDelDia({ registros: [], guardada: null }), { registros: [], guardada: null });
let pedido;
const repo = new AsistenciaRepositoryImpl({ apiDataSource: { getAsistenciaDelDia: async (gr, f) => { pedido = [gr, f]; return { registros: [{ estudiante_id: 1, estado: 'AUSENTE' }], guardada: g }; } } });
const r = await repo.delDia(7, HOY);
eq('el repositorio pide grupo y fecha', pedido, [7, HOY]);
eq('…y lo traduce', r.registros, [{ estudianteId: 1, estado: 'AUSENTE' }]);

console.log('\n── El caso de uso');
const caso = (delDia) => new AbrirRegistroDelDia({
    agendaDiariaRepository: { obtener: async (id, f) => ({ id, f }) },
    asistenciaRepository:   { delDia },
    estudianteRepository:   { listarPorGrupo: async () => ninos },
});
eq('agenda: pide al niño en la fecha', await caso().agenda(100, HOY), { id: 100, f: HOY });
check('agenda sin niño: error claro', (await lanza(() => caso().agenda(null, HOY))) instanceof ValidationError);
const rr = await caso(async () => ({ registros: [{ estudianteId: 3, estado: 'AUSENTE' }], guardada: g })).asistencia(1, HOY);
eq('asistencia: lista con lo registrado', rr.lista.map(i => i.estado), ['ASISTIO', 'ASISTIO', 'AUSENTE']);
eq('…guardada y sinLeer', [rr.guardada, rr.sinLeer], [g, false]);
const rf = await caso(async () => { throw new Error('red'); }).asistencia(1, HOY);
eq('si no se puede leer lo registrado: lista como día nuevo, sinLeer', [rf.lista.map(i => i.estado), rf.sinLeer], [['ASISTIO', 'ASISTIO', 'ASISTIO'], true]);
check('asistencia sin grupo: error claro', (await lanza(() => caso().asistencia('', HOY))) instanceof ValidationError);

console.log(`\nResultado: ${ok} correctas, ${fail} fallidas`);
if (fail) process.exit(1);
