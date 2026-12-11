/**
 * mi-agenda.test.mjs — La agenda personal del director (2026-12-11).
 *
 * Se ejecuta con:  node tests/mi-agenda.test.mjs
 *
 * Los textos de validación son LOS MISMOS que mi_agenda_comun.php (y que el
 * banco tests-backend/pruebas/mi_agenda.php): si se cambia una palabra aquí,
 * hay que cambiarla allí. Cuando llegue Android (versión 3.0), su prueba los
 * copia también.
 */
import { aMiAgenda, aActividadAgenda } from '../src/data/dto/mappers.js';
import { ActividadAgenda, NuevaActividad, itemsDelDia, semanaDe, tituloSemana, textoHoraActividad, textoPendientes,
         choquesDeHorario, textoChoque, validarActividad, TEXTO_DIA_LIBRE, TEXTO_CONFIRMAR_ELIMINAR_ACTIVIDAD,
         TEXTO_EVENTO_DEL_JARDIN } from '../src/domain/entities/MiAgenda.js';
import { Evento } from '../src/domain/entities/Evento.js';
import { AdministrarMiAgenda } from '../src/domain/usecases/AdministrarMiAgenda.js';
import { ObtenerMenuPorRol } from '../src/domain/usecases/ObtenerMenuPorRol.js';
import { Novedad } from '../src/domain/entities/Novedad.js';
import { Sesion, Rol } from '../src/domain/entities/Sesion.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, real, esperado) => check(n, JSON.stringify(real) === JSON.stringify(esperado),
                                        `→ ${JSON.stringify(real)} (esperado ${JSON.stringify(esperado)})`);

const HOY = '2026-12-11';   // viernes
const act = (o) => new ActividadAgenda({ id: 1, categoria: 'reunion', categoriaNombre: 'Reunión', color: 'azul',
                                         titulo: 'Reunión', fecha: '2026-12-14', ...o });
const ev = (o) => new Evento({ id: 1, tipo: 'reunion', tipoNombre: 'Reunión de padres', color: 'azul', titulo: 'Evento',
                               fechaInicio: '2026-12-14', ...o });

console.log('\n── El mapeo ──');
const ag = aMiAgenda({ success: true, hoy: HOY, desde: HOY, hasta: '2027-01-10',
    categorias: [{ clave: 'reunion', nombre: 'Reunión', color: 'azul' }],
    actividades: [{ id: '7', categoria: 'cita', categoria_nombre: 'Cita', color: 'morado', titulo: 'Papá de Juanito',
                    lugar: null, nota: '', fecha: '2026-12-14', hora_inicio: '13:00', hora_fin: '14:00', todo_el_dia: false,
                    hecha: false }],
    eventos: [{ id: '3', tipo: 'reunion', tipo_nombre: 'Reunión de padres', color: 'azul', titulo: 'Asamblea',
                fecha_inicio: '2026-12-15', fecha_fin: '2026-12-15', hora_inicio: '18:00', puede_editar: true }] });
check('trae hoy, rango y categorías', ag.hoy === HOY && ag.hasta === '2027-01-10' && ag.categorias[0].clave === 'reunion');
const a7 = ag.actividades[0];
check('la actividad, con números como números', a7 instanceof ActividadAgenda && a7.id === 7 && a7.horaFin === '14:00' && a7.hecha === false);
check('los eventos, como eventos', ag.eventos[0] instanceof Evento && ag.eventos[0].id === 3);
check('una respuesta rota no revienta', aMiAgenda(null).actividades.length === 0 && aMiAgenda(null).eventos.length === 0);
check('"hecha" sólo si es true', aActividadAgenda({ id: 1, hecha: 1 }).hecha === false && aActividadAgenda({ id: 1, hecha: true }).hecha === true);
check('sin hora: todo el día', aActividadAgenda({ id: 1, fecha: HOY }).todoElDia === true);

console.log('\n── Cómo se dice la hora ──');
eq('todo el día', textoHoraActividad(act({})), 'Todo el día');
eq('con inicio y fin', textoHoraActividad(act({ horaInicio: '08:00', horaFin: '12:00' })), '8:00 a. m. – 12:00 p. m.');
eq('sólo inicio', textoHoraActividad(act({ horaInicio: '13:30' })), '1:30 p. m.');
eq('pendientes: varias', textoPendientes([act({}), act({ hecha: true }), act({})]), '2 pendientes');
eq('pendientes: una', textoPendientes([act({}), act({ hecha: true })]), '1 pendiente');
eq('pendientes: todo hecho', textoPendientes([act({ hecha: true })]), 'Todo hecho');
eq('pendientes: nada anotado', textoPendientes([]), '');
eq('día libre', TEXTO_DIA_LIBRE, 'Nada anotado para este día.');
eq('confirmar borrar', TEXTO_CONFIRMAR_ELIMINAR_ACTIVIDAD, 'Se borrará de su agenda y no se puede deshacer.');
eq('la etiqueta de los eventos', TEXTO_EVENTO_DEL_JARDIN, 'Evento del jardín');

console.log('\n── El orden de un día ──');
const dia = itemsDelDia('2026-12-14', [
    act({ id: 1, titulo: 'Tarde', horaInicio: '15:00' }),
    act({ id: 2, titulo: 'Todo el día (act)' }),
    act({ id: 3, titulo: 'Mañana', horaInicio: '08:00' }),
    act({ id: 4, titulo: 'Otro día', fecha: '2026-12-15', horaInicio: '07:00' }),
    act({ id: 5, titulo: 'Misma hora que el evento', horaInicio: '18:00' }),
], [
    ev({ id: 10, titulo: 'Evento a las 18', horaInicio: '18:00' }),
    ev({ id: 11, titulo: 'Evento todo el día' }),
    ev({ id: 12, titulo: 'Vacaciones', fechaInicio: '2026-12-10', fechaFin: '2026-12-20', horaInicio: '07:00' }),
    ev({ id: 13, titulo: 'Otro día (ev)', fechaInicio: '2026-12-16' }),
]);
eq('todo el día primero (eventos antes), luego por hora, a la misma hora el evento primero',
   dia.map(x => x.item.titulo),
   ['Evento todo el día', 'Vacaciones', 'Todo el día (act)', 'Mañana', 'Tarde', 'Evento a las 18', 'Misma hora que el evento']);
check('cada uno sabe qué es', dia[0].tipo === 'evento' && dia[2].tipo === 'actividad');
eq('un día sin nada', itemsDelDia('2026-12-25', [act({})], []), []);
eq('el primer día de un evento largo sí cuenta su hora',
   itemsDelDia('2026-12-10', [act({ fecha: '2026-12-10', horaInicio: '06:00', titulo: 'A las 6' })],
               [ev({ fechaInicio: '2026-12-10', fechaFin: '2026-12-20', horaInicio: '07:00', titulo: 'Vacaciones' })]).map(x => x.item.titulo),
   ['A las 6', 'Vacaciones']);

console.log('\n── La semana ──');
eq('de lunes a domingo, desde un viernes', semanaDe(HOY),
   ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']);
eq('desde un domingo, la semana que termina ese domingo', semanaDe('2026-12-13')[0], '2026-12-07');
eq('desde un lunes, empieza ese lunes', semanaDe('2026-12-14')[0], '2026-12-14');
eq('título en un mes', tituloSemana(semanaDe('2026-12-14'), HOY), 'Del 14 al 20 de diciembre');
eq('título entre meses y años', tituloSemana(semanaDe('2026-12-30'), HOY), 'Del 28 de diciembre al 3 de enero de 2027');
eq('título entre meses del mismo año', tituloSemana(semanaDe('2026-11-30'), HOY), 'Del 30 de noviembre al 6 de diciembre');

console.log('\n── Los choques de horario ──');
const yaTiene = [
    act({ id: 1, titulo: 'Reunión de profesores', horaInicio: '08:00', horaFin: '12:00' }),
    act({ id: 2, titulo: 'Sin fin', horaInicio: '14:00' }),
    act({ id: 3, titulo: 'Hecha', horaInicio: '09:00', horaFin: '10:00', hecha: true }),
    act({ id: 4, titulo: 'Todo el día' }),
    act({ id: 5, titulo: 'Otro día', fecha: '2026-12-15', horaInicio: '09:00' }),
];
const eventos = [ev({ titulo: 'Asamblea', horaInicio: '10:30', horaFin: '11:00' }), ev({ titulo: 'Sin hora' })];
const nueva = (o) => new NuevaActividad({ fecha: '2026-12-14', ...o });
eq('se cruza con una actividad y un evento', choquesDeHorario(nueva({ horaInicio: '10:00', horaFin: '11:00' }), yaTiene, eventos),
   ['Asamblea', 'Reunión de profesores']);
eq('pegada al final no choca (12:00 a 13:00)', choquesDeHorario(nueva({ horaInicio: '12:00', horaFin: '13:00' }), yaTiene, []), []);
eq('una sin fin cuenta como una hora (14:30 choca con la de las 14:00)',
   choquesDeHorario(nueva({ horaInicio: '14:30' }), yaTiene, []), ['Sin fin']);
eq('las 15:00 ya no', choquesDeHorario(nueva({ horaInicio: '15:00' }), yaTiene, []), []);
eq('lo hecho, lo de todo el día y lo de otro día no choca', choquesDeHorario(nueva({ horaInicio: '07:00', horaFin: '07:30' }), yaTiene, eventos), []);
eq('una nueva de todo el día no choca con nada', choquesDeHorario(nueva({}), yaTiene, eventos), []);
eq('al editarla no choca consigo misma', choquesDeHorario(nueva({ actividadId: 1, horaInicio: '08:00', horaFin: '09:00' }), yaTiene, []), []);
eq('aviso con uno', textoChoque(['Reunión de profesores']), 'A esa hora ya tiene "Reunión de profesores". Puede guardarla igual.');
eq('aviso con tres', textoChoque(['A', 'B', 'C']), 'A esa hora ya tiene "A", "B" y "C". Puede guardarla igual.');
eq('sin choques, nada', textoChoque([]), '');

console.log('\n── Lo que se exige (mismos textos que el servidor) ──');
const base = { categoria: 'reunion', titulo: 'Reunión de profesores', fecha: '2026-12-14', horaInicio: '08:00', horaFin: '12:00' };
const v = (o) => validarActividad(new NuevaActividad({ ...base, ...o }), HOY);
eq('lo correcto pasa', v({}), null);
eq('todo el día pasa', v({ horaInicio: '', horaFin: '' }), null);
eq('un día pasado pasa', v({ fecha: '2026-12-01' }), null);
eq('sin título', v({ titulo: '  ' }), 'El título es obligatorio.');
eq('título largo (cuenta letras, no bytes)', v({ titulo: 'á'.repeat(151) }), 'El título no puede pasar de 150 caracteres.');
eq('150 letras con tilde sí', v({ titulo: 'á'.repeat(150) }), null);
eq('sin categoría', v({ categoria: '' }), 'Elija la categoría.');
eq('lugar largo', v({ lugar: 'l'.repeat(151) }), 'El lugar no puede pasar de 150 caracteres.');
eq('nota larga', v({ nota: 'n'.repeat(2001) }), 'La nota no puede pasar de 2000 caracteres.');
eq('fecha que no existe', v({ fecha: '2026-02-30' }), 'La fecha no es válida.');
eq('sin fecha', v({ fecha: '' }), 'La fecha no es válida.');
eq('fecha muy lejana', v({ fecha: '2030-06-01' }), 'La fecha está demasiado lejos de hoy.');
eq('fin sin inicio', v({ horaInicio: '', horaFin: '10:00' }), 'Indique la hora de inicio.');
eq('hora imposible', v({ horaInicio: '24:00' }), 'La hora no es válida.');
eq('fin antes del inicio', v({ horaFin: '07:00' }), 'La hora de fin debe ser posterior a la de inicio.');
eq('fin igual al inicio', v({ horaFin: '08:00' }), 'La hora de fin debe ser posterior a la de inicio.');

console.log('\n── El caso de uso ──');
const llamadas = [];
const repo = {
    listar: async (r) => { llamadas.push(['listar', r]); return aMiAgenda({}); },
    guardar: async (n) => { llamadas.push(['guardar', n.titulo]); return act({}); },
    marcar: async (id, h) => { llamadas.push(['marcar', id, h]); return act({ hecha: h }); },
    eliminar: async (id) => { llamadas.push(['eliminar', id]); },
};
const caso = new AdministrarMiAgenda({ miAgendaRepository: repo });
let error = null;
try { await caso.guardar(new NuevaActividad({ ...base, titulo: '' }), { hoy: HOY }); } catch (e) { error = e; }
check('no envía lo inválido', error instanceof ValidationError && error.message === 'El título es obligatorio.' && llamadas.length === 0);
await caso.guardar(new NuevaActividad(base), { hoy: HOY });
check('envía lo válido', llamadas.at(-1)[0] === 'guardar');
await caso.marcar(5, true);
check('marca como hecha', JSON.stringify(llamadas.at(-1)) === '["marcar",5,true]');
await caso.marcar(5, 'si');
check('"hecha" que no es true va como false', llamadas.at(-1)[2] === false);
eq('eliminar responde el texto', await caso.eliminar(5), 'Actividad eliminada.');
error = null;
try { await caso.eliminar(null); } catch (e) { error = e; }
check('eliminar sin id no llama', error instanceof ValidationError && llamadas.at(-1)[0] === 'eliminar' && llamadas.at(-1)[1] === 5);

console.log('\n── El menú y los avisos ──');
const menu = new ObtenerMenuPorRol();
const opciones = (r) => menu.ejecutar(new Sesion({ userType: r, userId: 1 }));
check('el director ve "Mi Agenda"', opciones(Rol.DIRECTOR).some(o => o.ruta === 'mi-agenda' && o.texto === 'Mi Agenda'));
check('justo después de Fotos del Colegio', opciones(Rol.DIRECTOR).findIndex(o => o.ruta === 'mi-agenda')
    === opciones(Rol.DIRECTOR).findIndex(o => o.ruta === 'fotos-colegio') + 1);
for (const r of [Rol.PROFESIONAL, Rol.PADRE, Rol.SOPORTE]) {
    check(`${r} no la ve`, !opciones(r).some(o => o.ruta === 'mi-agenda'));
}
const aviso = new Novedad({ tipo: 'mi_agenda', clave: 'mi-agenda-manana:7:2026-12-12', titulo: 'Mañana en tu agenda: X' });
check('el recordatorio lleva a Mi agenda', aviso.rutaDestino() === 'mi-agenda');
check('con su icono', aviso.icono() === 'today');

console.log(`\n${ok} pasan, ${fail} fallan`);
process.exit(fail ? 1 : 0);
