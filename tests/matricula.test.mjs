/**
 * matricula.test.mjs — Matricular hermanos (2026-12-14): buscar acudientes del
 * jardín, textos de las maquetas aprobadas, la llamada única y sus errores.
 *
 * Se ejecuta con:  node tests/matricula.test.mjs
 */
import {
    buscarAcudientes, textoHijos, textoParentescoDocumento, textoContacto, inicialesAcudiente, notaVinculo,
    avisoDocumentoDelJardin, resumenMatricula, enLista, normalizar, documentoConsultable, AVISO_OTRO_JARDIN,
    PISTA_HERMANO, ERROR_MISMO_ACUDIENTE, ERROR_PRIMER_ACUDIENTE, MAXIMO_RESULTADOS,
} from '../src/domain/entities/Matricula.js';
import { aAcudienteDelJardin, desdeMatricula, aResultadoMatricula } from '../src/data/dto/mappers.js';
import { EstudianteRepositoryImpl } from '../src/data/repositories/EstudianteRepositoryImpl.js';
import { CrearEstudianteCompleto } from '../src/domain/usecases/CrearEstudianteCompleto.js';
import { AcudientesDelJardin } from '../src/domain/usecases/AcudientesDelJardin.js';
import { Acudiente } from '../src/domain/entities/Estudiante.js';
import { ServerError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, real, esperado) => check(n, JSON.stringify(real) === JSON.stringify(esperado),
                                        `→ ${JSON.stringify(real)} (esperado ${JSON.stringify(esperado)})`);
const lanza = async (f) => { try { await f(); return null; } catch (e) { return e; } };

// Como llegan de acudientes_del_jardin.php (el ejemplo de las maquetas).
const crudoMaria = { id: 50, tipo_documento: 'CC', documento: '52345678', nombres: 'María', apellidos: 'Gómez Silva',
    parentesco: 'Mamá', telefono: '310 555 1234', email: 'maria.gomez@ejemplo.com', activo: true,
    hijos: [{ id: 100, nombre: 'Andrea Ramírez Gómez', grupos: ['Exploradores'] }] };
const maria = aAcudienteDelJardin(crudoMaria);
const carlos = aAcudienteDelJardin({ ...crudoMaria, id: 51, documento: '80123456', nombres: 'Carlos',
    apellidos: 'Ramírez Peña', parentesco: 'Papá', telefono: '601 555 9876', email: 'carlos.ramirez@ejemplo.com' });
const luisa = aAcudienteDelJardin({ id: 52, tipo_documento: 'CC', documento: '1020304050', nombres: 'Luisa Fernanda',
    apellidos: 'Pérez', parentesco: 'Mamá', activo: false,
    hijos: [{ id: 101, nombre: 'Sara Pérez', grupos: ['Pollitos', 'Ballet'] }, { id: 102, nombre: 'Juan Pérez', grupos: [] }] });
const LISTA = [maria, carlos, luisa];

console.log('\n── Mapeo del acudiente del jardín');
eq('campos en camelCase', [maria.id, maria.tipoDocumento, maria.documento, maria.parentesco, maria.activo],
   [50, 'CC', '52345678', 'Mamá', true]);
eq('niños con sus grupos', maria.hijos, [{ id: 100, nombre: 'Andrea Ramírez Gómez', grupos: ['Exploradores'] }]);
check('activo:false se respeta', luisa.activo === false);
check('sin hijos ni activo → lista vacía y activo', (() => { const a = aAcudienteDelJardin({ id: 9 });
    return a.hijos.length === 0 && a.activo === true; })());
check('nunca trae contraseña', !('password' in aAcudienteDelJardin({ ...crudoMaria, password: 'x' })));

console.log('\n── Buscar (maqueta 2)');
eq('por el nombre del hermano: "Andrea" → mamá y papá', buscarAcudientes(LISTA, 'Andrea').map(a => a.id), [50, 51]);
eq('sin tildes ni mayúsculas: "MARIA gomez"', buscarAcudientes(LISTA, 'MARIA gomez').map(a => a.id), [50]);
eq('por documento', buscarAcudientes(LISTA, '8012').map(a => a.id), [51]);
eq('todas las palabras deben estar: "andrea carlos"', buscarAcudientes(LISTA, 'andrea carlos').map(a => a.id), [51]);
eq('por apellido con tilde escrita sin ella: "perez"', buscarAcudientes(LISTA, 'perez').map(a => a.id), [52]);
eq('menos de 2 letras: nada', buscarAcudientes(LISTA, 'a'), []);
eq('vacío: nada', buscarAcudientes(LISTA, '   '), []);
eq('excluye al ya elegido en la otra sección', buscarAcudientes(LISTA, 'Andrea', [50]).map(a => a.id), [51]);
check(`a lo sumo ${MAXIMO_RESULTADOS} resultados`, buscarAcudientes(
    Array.from({ length: 20 }, (_, i) => ({ ...maria, id: i })), 'maria').length === MAXIMO_RESULTADOS);
eq('sin coincidencias: lista vacía', buscarAcudientes(LISTA, 'zzz'), []);

console.log('\n── Textos de la tarjeta (maquetas 2-4)');
eq('parentesco y documento', textoParentescoDocumento(maria), 'Mamá · CC 52345678');
eq('contacto', textoContacto(maria), '310 555 1234 · maria.gomez@ejemplo.com');
eq('contacto sin teléfono', textoContacto({ email: 'a@b.co' }), 'a@b.co');
eq('de quién es acudiente', textoHijos(maria), 'Acudiente de Andrea Ramírez Gómez (Exploradores)');
eq('varios niños, uno sin grupo', textoHijos(luisa), 'Acudiente de Sara Pérez (Pollitos, Ballet) y Juan Pérez');
eq('iniciales', inicialesAcudiente(carlos), 'CR');
eq('iniciales con dos nombres', inicialesAcudiente(luisa), 'LP');
eq('enLista de tres', enLista(['A', 'B', 'C']), 'A, B y C');
check('la pista nombra el botón', PISTA_HERMANO.includes('Ya registrado') && PISTA_HERMANO.includes('contraseña'));

console.log('\n── Nota verde (maqueta 3)');
eq('María, con el nombre del niño escrito', notaVinculo(maria, 'Tomás'),
   'Se vincula con su cuenta actual: María entra con el mismo correo y contraseña, y verá a Andrea y a Tomás.');
eq('con dos niños ya en el jardín', notaVinculo(luisa, 'Pablo'),
   'Se vincula con su cuenta actual: Luisa entra con el mismo correo y contraseña, y verá a Sara, a Juan y a Pablo.');
eq('aún sin el nombre del niño', notaVinculo(maria, ''),
   'Se vincula con su cuenta actual: María entra con el mismo correo y contraseña, y verá a Andrea y al niño que está matriculando.');

console.log('\n── Avisos del documento (maquetas 5 y 6)');
const naranja = avisoDocumentoDelJardin(maria);
eq('título naranja', naranja.titulo, 'Este documento ya está registrado');
eq('texto naranja', naranja.texto,
   'Es de María Gómez Silva (Mamá), acudiente de Andrea Ramírez Gómez. Si es la misma persona, use su cuenta: no hace falta escribir el resto.');
eq('botones', [naranja.usar, naranja.revisar], ['Usar su cuenta', 'Revisar el número']);
check('aviso rojo: otro jardín y soporte', AVISO_OTRO_JARDIN.titulo.includes('otro jardín') && AVISO_OTRO_JARDIN.texto.includes('soporte'));
check('documento consultable: 52345678 sí; 123, "52.345" y vacío no',
      documentoConsultable('52345678') && !documentoConsultable('123') && !documentoConsultable('52.345') && !documentoConsultable(''));

console.log('\n── Diálogo final (maqueta 7)');
const respuesta = aResultadoMatricula({ success: true, estudiante_id: 103, nombre: 'Tomás Ramírez Gómez',
    grupo: { id: 7, nombre_grupo: 'Exploradores' },
    acudientes: [{ id: 50, nombre: 'María Gómez Silva', reutilizado: true, hijos: ['Andrea Ramírez Gómez', 'Tomás Ramírez Gómez'] },
                 { id: 51, nombre: 'Carlos Ramírez Peña', reutilizado: true, hijos: ['Andrea Ramírez Gómez', 'Tomás Ramírez Gómez'] }] });
eq('mapeo de la respuesta', [respuesta.estudianteId, respuesta.grupo], [103, { id: 7, nombre: 'Exploradores' }]);
const t = resumenMatricula(respuesta, 'Masculino');
eq('título', t.titulo, 'Tomás quedó matriculado');
eq('párrafos', t.parrafos, ['Grupo: Exploradores.',
   'Acudientes: María Gómez Silva y Carlos Ramírez Peña, con sus cuentas de siempre. Desde ahora ven a Andrea y a Tomás en la app.']);
eq('botones', [t.otro, t.ficha], ['Matricular otro', 'Ver su ficha']);
eq('niña → "matriculada"', resumenMatricula({ ...respuesta, nombre: 'Sara Ruiz' }, 'Femenino').titulo, 'Sara quedó matriculada');
const mixto = resumenMatricula(aResultadoMatricula({ estudiante_id: 1, nombre: 'Sara Ruiz', grupo: { id: 7, nombre_grupo: 'Exploradores' },
    acudientes: [{ id: 50, nombre: 'María Gómez Silva', reutilizado: true, hijos: ['Andrea Ramírez', 'Sara Ruiz'] },
                 { id: 60, nombre: 'Luisa Peña', reutilizado: false, hijos: ['Sara Ruiz'] }] }), 'Femenino');
eq('uno de siempre y uno nuevo', mixto.parrafos.slice(1), [
   'Acudiente: María Gómez Silva, con su cuenta de siempre. Desde ahora ve a Andrea y a Sara en la app.',
   'Cuenta nueva: Luisa Peña. Entra a la app con su correo y la contraseña que le puso.']);

console.log('\n── El cuerpo de matricular_estudiante.php');
const nuevo = new Acudiente({ tipoDocumento: 'CC', documento: '999', nombres: 'Luisa', apellidos: 'Peña', parentesco: 'Tía',
                              telefono: '300', email: 'l@x.co', direccion: '', password: 'Clave1' });
const cuerpo = desdeMatricula({ estudiante: { colegioId: 1, tipoDocumento: 'NUIP', documento: 'N1', nombres: 'Tomás',
    apellidos: 'Ramírez', fechaNacimiento: '2023-02-10', genero: 'Masculino' }, grupoId: '7',
    acudientes: [{ padreId: 50 }, nuevo] });
eq('acudiente ya registrado → solo padre_id', cuerpo.acudientes[0], { padre_id: 50 });
eq('acudiente nuevo → sus datos', [cuerpo.acudientes[1].documento, cuerpo.acudientes[1].parentesco, cuerpo.acudientes[1].password],
   ['999', 'Tía', 'Clave1']);
check('el niño va sin colegio_id (el servidor usa el de la sesión)', !('colegio_id' in cuerpo.estudiante) && cuerpo.estudiante.documento === 'N1');
eq('grupo', cuerpo.grupo_id, '7');

console.log('\n── Caso de uso: una sola llamada, todo o nada');
const SESION = { colegioId: 1 };
let llamadas = [];
const repo = { async matricular(p) { llamadas.push(p); return { estudianteId: 1 }; } };
const uc = new CrearEstudianteCompleto({ estudianteRepository: repo });
const vacio = new Acudiente({ tipoDocumento: '', documento: '' });

await uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: { padreId: 50 }, acudiente2: { padreId: 51 }, grupoId: 7 });
eq('dos ya registrados → una sola llamada con los dos', [llamadas.length, llamadas[0].acudientes], [1, [{ padreId: 50 }, { padreId: 51 }]]);
llamadas = [];
await uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: { padreId: '50' }, acudiente2: nuevo, grupoId: 7 });
check('ya registrado + nuevo', llamadas[0].acudientes[0].padreId === 50 && llamadas[0].acudientes[1] === nuevo);
llamadas = [];
await uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: nuevo, acudiente2: vacio, grupoId: 7 });
check('acudiente 2 incompleto se omite', llamadas[0].acudientes.length === 1);
llamadas = [];
await uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: nuevo, acudiente2: null, grupoId: 7 });
check('acudiente 2 "Ya registrado" sin elegir (null) se omite', llamadas[0].acudientes.length === 1);
llamadas = [];
let e = await lanza(() => uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: null, acudiente2: nuevo, grupoId: 7 }));
check('acudiente 1 "Ya registrado" sin elegir → error sin llamar', e?.name === 'ValidationError'
      && e.message === ERROR_PRIMER_ACUDIENTE && llamadas.length === 0, e?.message);
e = await lanza(() => uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: vacio, grupoId: 7 }));
check('acudiente 1 nuevo incompleto → error', e?.name === 'ValidationError' && llamadas.length === 0);
e = await lanza(() => uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: { padreId: 50 }, acudiente2: { padreId: '50' }, grupoId: 7 }));
check('el mismo acudiente dos veces → error', e?.message === ERROR_MISMO_ACUDIENTE && llamadas.length === 0);
e = await lanza(() => uc.ejecutar({ sesion: SESION, estudiante: {}, acudiente1: { padreId: 50 }, grupoId: '' }));
check('sin grupo → error', e?.name === 'ValidationError' && llamadas.length === 0);
e = await lanza(() => uc.ejecutar({ sesion: {}, estudiante: {}, acudiente1: { padreId: 50 }, grupoId: 7 }));
check('sin colegio en la sesión → AuthError', e?.name === 'AuthError');

console.log('\n── Repositorio: la respuesta y el 409 con "Usar su cuenta"');
const apiOk = { async matricular(c) { this.cuerpo = c; return { success: true, estudiante_id: 7, nombre: 'Tomás R',
                grupo: { id: 7, nombre_grupo: 'Exploradores' }, acudientes: [] }; },
                async getAcudientesDelJardin(doc) { this.doc = doc;
                    return doc == null ? { success: true, acudientes: [crudoMaria] } : { success: true, estado: 'jardin', acudiente: crudoMaria }; } };
const repoReal = new EstudianteRepositoryImpl({ apiDataSource: apiOk });
const r = await repoReal.matricular({ estudiante: { documento: 'N1' }, grupoId: 7, acudientes: [{ padreId: 50 }] });
eq('devuelve el resultado mapeado', [r.estudianteId, r.grupo?.nombre], [7, 'Exploradores']);
eq('manda el cuerpo de la matrícula', apiOk.cuerpo.acudientes, [{ padre_id: 50 }]);
eq('lista del jardín mapeada', (await repoReal.acudientesDelJardin()).map(a => a.id), [50]);
const sit = await repoReal.situacionDocumentoAcudiente(' 52345678 ');
check('situación de un documento (recortado)', apiOk.doc === '52345678' && sit.estado === 'jardin' && sit.acudiente.id === 50);

const api409 = { async matricular() { throw new ServerError('Acudiente 1: Este documento ya está registrado…', 409,
                 { success: false, codigo: 'acudiente_ya_registrado', numero: 1, acudiente: crudoMaria }); } };
e = await lanza(() => new EstudianteRepositoryImpl({ apiDataSource: api409 })
    .matricular({ estudiante: {}, grupoId: 7, acudientes: [nuevo] }));
check('el 409 conserva código y número, y trae al acudiente ya mapeado', e?.status === 409
      && e.datos?.codigo === 'acudiente_ya_registrado' && e.datos?.numero === 1 && e.acudiente?.tipoDocumento === 'CC', JSON.stringify(e));

console.log('\n── AcudientesDelJardin');
let preguntas = 0;
const ucAcu = new AcudientesDelJardin({ estudianteRepository: { async situacionDocumentoAcudiente() { preguntas++; return { estado: 'otro_jardin' }; },
                                                                async acudientesDelJardin() { return LISTA; } } });
eq('documento corto: no pregunta y es libre', [(await ucAcu.situacionDe('123')).estado, preguntas], ['libre', 0]);
eq('documento válido: pregunta', [(await ucAcu.situacionDe('79555123')).estado, preguntas], ['otro_jardin', 1]);
eq('lista', (await ucAcu.listar()).length, 3);
check('normalizar quita tildes y espacios', normalizar('  Ñandú   GÓMEZ ') === 'nandu gomez');

console.log(`\n${ok} pasan, ${fail} fallan`);
if (fail) process.exit(1);
