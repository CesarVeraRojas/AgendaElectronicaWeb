/**
 * grupos-del-nino.test.mjs — Un niño en varios grupos (2026-12-11).
 *
 * Se ejecuta con:  node tests/grupos-del-nino.test.mjs
 */
import { agruparPertenencias, listaConY, textoTambienEn, textoGruposDe, estaEnGrupo, puedeQuitarse, tituloGrupos,
         textoBotonAgregar, textoAgregados, confirmacionQuitar, avisoUltimoGrupo, grupoCorto } from '../src/domain/entities/GruposDelNino.js';
import { aPertenenciaGrupo, aGrupoDeNino } from '../src/data/dto/mappers.js';
import { GestionarGruposDelNino } from '../src/domain/usecases/GestionarGruposDelNino.js';
import { DirectorioRepositoryImpl } from '../src/data/repositories/DirectorioRepositoryImpl.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, real, esperado) => check(n, JSON.stringify(real) === JSON.stringify(esperado),
                                        `→ ${JSON.stringify(real)} (esperado ${JSON.stringify(esperado)})`);
const lanza = async (f) => { try { await f(); return null; } catch (e) { return e; } };

console.log('\n── Lo que manda el servidor');
eq('pertenencia', aPertenenciaGrupo({ estudiante_id: '7', grupo_id: '2', nombre_grupo: 'Ballet' }),
   { estudianteId: 7, grupoId: 2, nombreGrupo: 'Ballet' });
eq('grupo de un niño', aGrupoDeNino({ id: '3', nombre_grupo: 'Karate' }), { id: 3, nombre: 'Karate' });
eq('grupoCorto acepta nombreGrupo (entidad Grupo)', grupoCorto({ id: '1', nombreGrupo: 'Exploradores' }), { id: 1, nombre: 'Exploradores' });

console.log('\n── Agrupar por niño');
const mapa = agruparPertenencias([
    { estudianteId: 1, grupoId: 3, nombreGrupo: 'Karate' }, { estudianteId: 1, grupoId: 1, nombreGrupo: 'Exploradores' },
    { estudianteId: 1, grupoId: 2, nombreGrupo: 'Ballet' }, { estudianteId: 2, grupoId: 1, nombreGrupo: 'Exploradores' },
]);
eq('los grupos de cada niño, por nombre', mapa.get(1).map(g => g.nombre), ['Ballet', 'Exploradores', 'Karate']);
eq('otro niño', mapa.get(2), [{ id: 1, nombre: 'Exploradores' }]);
check('un niño sin grupos no aparece', !mapa.has(9));
eq('lista vacía', agruparPertenencias().size, 0);

console.log('\n── Textos');
eq('uno', listaConY(['Ballet']), 'Ballet');
eq('dos', listaConY(['Ballet', 'Karate']), 'Ballet y Karate');
eq('tres', listaConY(['A', 'B', 'C']), 'A, B y C');
eq('"También en" sin el grupo que se mira', textoTambienEn(mapa.get(1), 2), 'También en Exploradores y Karate');
eq('"También en" con el id como texto (viene del select)', textoTambienEn(mapa.get(2), '3'), 'También en Exploradores');
eq('sólo en este grupo: nada', textoTambienEn(mapa.get(2), 1), '');
eq('grupos en la lista para agregar', textoGruposDe(mapa.get(1)), 'Ballet · Exploradores · Karate');
eq('sin grupo', textoGruposDe([]), 'Sin grupo');
check('estaEnGrupo', estaEnGrupo(mapa.get(1), '2') && !estaEnGrupo(mapa.get(2), 2));
check('con dos grupos se puede quitar', puedeQuitarse(mapa.get(1)));
check('con uno, no', !puedeQuitarse(mapa.get(2)) && !puedeQuitarse([]));
eq('título', [tituloGrupos(1), tituloGrupos(3)], ['Grupo (1)', 'Grupos (3)']);
eq('botón sin marcar', textoBotonAgregar(0, 'Ballet'), 'Marque los niños que quiere agregar');
eq('botón con 1', textoBotonAgregar(1, 'Ballet'), 'Agregar 1 niño a Ballet');
eq('botón con 3', textoBotonAgregar(3, 'Ballet'), 'Agregar 3 niños a Ballet');
eq('agregados', [textoAgregados(1, 'Ballet'), textoAgregados(4, 'Ballet')], ['1 niño agregado a Ballet.', '4 niños agregados a Ballet.']);

const lucia = { id: 5, nombres: 'Lucía', apellidos: 'Peña Torres' };
const c = confirmacionQuitar(lucia, { id: 2, nombre: 'Ballet' }, [{ id: 4, nombre: 'Párvulos' }, { id: 2, nombre: 'Ballet' }]);
eq('confirmación: título', c.titulo, '¿Quitar a Lucía Peña Torres del grupo Ballet?');
eq('confirmación: dice dónde sigue', c.parrafos[0], 'Dejará de recibir los mensajes y las fotos que se envíen a Ballet. Sigue en Párvulos.');
check('confirmación: no se borra nada', c.parrafos[1].includes('No se borra nada'));
const u = avisoUltimoGrupo({ id: 6, nombres: 'Emilio', apellidos: 'Rojas Pardo' }, { id: 1, nombre: 'Exploradores' });
eq('aviso del último grupo: título', u.titulo, 'Emilio debe quedar en al menos un grupo');
check('aviso: cómo cambiarlo de grupo', u.parrafos[1] === 'Si quiere cambiarlo de grupo, primero agréguelo al nuevo y después quítelo de Exploradores.');

console.log('\n── Repositorio contra un servidor falso');
const llamadas = [];
const api = {
    getGruposDeEstudiante: async (id = null) => { llamadas.push(['get', id]);
        return id ? { success: true, grupos: [{ id: 2, nombre_grupo: 'Ballet' }] }
                  : { success: true, pertenencias: [{ estudiante_id: 1, grupo_id: 2, nombre_grupo: 'Ballet' }] }; },
    asignarGrupo: async (cuerpo) => { llamadas.push(['asignar', cuerpo]);
        if (cuerpo.estudiante_id === 99) throw new Error('El estudiante ya está asignado'); return { success: true }; },
    quitarEstudianteDeGrupo: async (e, g) => { llamadas.push(['quitar', e, g]); return { success: true }; },
};
const repo = new DirectorioRepositoryImpl({ apiDataSource: api });
eq('pertenencias', await repo.pertenencias(), [{ estudianteId: 1, grupoId: 2, nombreGrupo: 'Ballet' }]);
eq('grupos de un niño', await repo.gruposDe(1), [{ id: 2, nombre: 'Ballet' }]);
eq('respuesta rara: lista vacía', await new DirectorioRepositoryImpl({ apiDataSource: { getGruposDeEstudiante: async () => ({ success: true }) } }).pertenencias(), []);

console.log('\n── Caso de uso');
const casos = new GestionarGruposDelNino({ directorioRepository: repo });
llamadas.length = 0;
const r = await casos.agregarNinosAGrupo(2, [1, 99, 3]);
eq('agrega uno por uno y sigue si uno falla', r.agregados, 2);
eq('dice cuál falló', r.fallidos.map(f => f.estudianteId), [99]);
eq('cada niño con el grupo en una lista', llamadas[0], ['asignar', { estudiante_id: 1, grupo_id: [2] }]);
check('sin niños marcados → ValidationError', (await lanza(() => casos.agregarNinosAGrupo(2, []))) instanceof ValidationError);
check('sin grupo → ValidationError', (await lanza(() => casos.agregarNinosAGrupo(null, [1]))) instanceof ValidationError);

llamadas.length = 0;
await casos.agregarAGrupos(7, [2, 3]);
eq('un niño a varios grupos en una llamada', llamadas, [['asignar', { estudiante_id: 7, grupo_id: [2, 3] }]]);
check('sin grupos marcados → ValidationError', (await lanza(() => casos.agregarAGrupos(7, []))) instanceof ValidationError);

llamadas.length = 0;
await casos.quitarDeGrupo(lucia, { id: 2, nombre: 'Ballet' }, [{ id: 4, nombre: 'Párvulos' }, { id: 2, nombre: 'Ballet' }]);
eq('quitar llama al servidor', llamadas, [['quitar', 5, 2]]);
llamadas.length = 0;
const e = await lanza(() => casos.quitarDeGrupo(lucia, { id: 2, nombre: 'Ballet' }, [{ id: 2, nombre: 'Ballet' }]));
check('su único grupo: ValidationError sin llamar al servidor', e instanceof ValidationError && llamadas.length === 0, e?.message);
check('…con el texto del aviso', e?.message.includes('al menos un grupo') === false && e?.message.includes('único grupo de Lucía'));
llamadas.length = 0;
await casos.quitarDeGrupo(lucia, { id: 2, nombre: 'Ballet' }, null);
eq('sin saber sus grupos: decide el servidor', llamadas, [['quitar', 5, 2]]);
eq('gruposDe ordena por nombre', await new GestionarGruposDelNino({ directorioRepository: { gruposDe: async () =>
    [{ id: 3, nombre: 'Karate' }, { id: 2, nombre: 'Ballet' }] } }).gruposDe(1), [{ id: 2, nombre: 'Ballet' }, { id: 3, nombre: 'Karate' }]);

console.log(`\n${ok} pasan, ${fail} fallan`);
if (fail) process.exit(1);
