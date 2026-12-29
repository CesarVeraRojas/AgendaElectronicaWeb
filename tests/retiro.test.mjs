/** retiro.test.mjs — Retirar a un niño y reintegrarlo (2026-12-29). node tests/retiro.test.mjs */
import { aNinoRetirado, aFichaDeRetirado } from '../src/data/dto/mappers.js';
import { textoEstabaEn, textoRetiradoEl, detalleDelRetiro, textoCuantosRetirados, textoResumenRetirados, confirmacionRetirar,
         motivoElegido, textoReintegrar, lineasDelHistorial, MOTIVOS_RETIRO, MAX_MOTIVO } from '../src/domain/entities/Retiro.js';
import { RetirarNino } from '../src/domain/usecases/RetirarNino.js';
import { DirectorioRepositoryImpl } from '../src/data/repositories/DirectorioRepositoryImpl.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, a, b) => check(n, JSON.stringify(a) === JSON.stringify(b), `→ ${JSON.stringify(a)} (esperado ${JSON.stringify(b)})`);
const falla = async (n, f) => { try { await f(); check(n, false); } catch (e) { check(n, e instanceof ValidationError, e.message); } };

const json = { id: '100', nombres: 'Samuel', apellidos: 'Ortiz', genero: 'M', tipo_documento: 'RC', documento: 'E1', foto_perfil: null,
               retirado_en: '2026-12-29 10:20:00', motivo: 'Cambio de ciudad', retirado_por: 'María Pérez', grupos: ['Ballet', 'Prejardín'] };
const n = aNinoRetirado(json);

console.log('\n── Textos');
eq('id numérico', n.id, 100);
eq('dos grupos', textoEstabaEn(n), 'Estaba en Ballet y Prejardín');
eq('tres grupos', textoEstabaEn({ grupos: ['A', 'B', 'C'] }), 'Estaba en A, B y C');
eq('uno', textoEstabaEn({ grupos: ['A'] }), 'Estaba en A');
eq('ninguno', textoEstabaEn({ grupos: [] }), '');
eq('fecha', textoRetiradoEl(n), 'Retirado el 29 de diciembre de 2026');
eq('una niña', textoRetiradoEl({ ...n, genero: 'F' }), 'Retirada el 29 de diciembre de 2026');
eq('detalle', detalleDelRetiro(n), ['Estaba en Ballet y Prejardín · Motivo: Cambio de ciudad', 'Lo retiró María Pérez']);
eq('detalle sin motivo ni grupos', detalleDelRetiro(aNinoRetirado({ id: 1, genero: 'F', retirado_por: 'Ana' })), ['La retiró Ana']);
eq('cuántos: 1', textoCuantosRetirados(1), '1 niño. Aquí puede consultarlos o reintegrarlos.');
eq('resumen', textoResumenRetirados(3, 3), '3 niños retirados');
eq('resumen con búsqueda', textoResumenRetirados(3, 1), '1 de 3 niños retirados');
check('la confirmación dice que nada se borra', JSON.stringify(confirmacionRetirar(n)).includes('Nada se borra'));
check('y nombra al niño', confirmacionRetirar(n).titulo === '¿Retirar a Samuel Ortiz del jardín?' && textoReintegrar(n).titulo === '¿Reintegrar a Samuel Ortiz?');
eq('historial', lineasDelHistorial({ asistencia: 182, agenda: 1, observaciones: 0, fotos: 1 }).map(l => l.texto), ['182 días registrados', '1 día', '0 notas', '1 foto']);

console.log('\n── Motivo');
eq('de la lista', motivoElegido('Cambio de ciudad', 'no cuenta'), 'Cambio de ciudad');
eq('otro, escrito', motivoElegido('Otro', '  Viaje  '), 'Viaje');
eq('otro, sin escribir', motivoElegido('Otro', ' '), 'Otro');
eq('sin indicar', motivoElegido(''), '');
eq('no pasa del máximo', motivoElegido('Otro', 'x'.repeat(300)).length, MAX_MOTIVO);
check('todos los de la lista caben', MOTIVOS_RETIRO.every(m => m.length <= MAX_MOTIVO));

console.log('\n── Caso de uso y repositorio');
const llamadas = [];
const api = {
    retirarEstudiante: async (...a) => llamadas.push(['retirar', ...a]), reintegrarEstudiante: async (...a) => llamadas.push(['reintegrar', ...a]),
    getEstudiantesRetirados: async (id = null) => id ? { nino: json, historial: { asistencia: '2' }, acudientes: [{ id: '40', nombres: 'Laura', apellidos: 'Vega', is_primary_contact: 1 }] } : { retirados: [json] },
};
const caso = new RetirarNino({ directorioRepository: new DirectorioRepositoryImpl({ apiDataSource: api }) });
await caso.retirar(100, 'Viaje'); await caso.reintegrar(100, '3');
eq('llama al servidor', llamadas, [['retirar', 100, 'Viaje'], ['reintegrar', 100, '3']]);
eq('lista', (await caso.listar()).map(x => x.nombres), ['Samuel']);
const f = await caso.ficha(100);
check('ficha', f.nino.id === 100 && f.historial.asistencia === 2 && f.historial.fotos === 0 && f.acudientes[0].esPrincipal);
eq('respuesta rara: vacía', aFichaDeRetirado({}).acudientes, []);
await falla('retirar sin niño', () => caso.retirar(null));
await falla('motivo largo', () => caso.retirar(1, 'x'.repeat(101)));
await falla('reintegrar sin grupo', () => caso.reintegrar(100, ''));
await falla('ficha sin niño', () => caso.ficha(null));

console.log(`\nResultado: ${ok} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
