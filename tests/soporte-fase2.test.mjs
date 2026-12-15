/**
 * soporte-fase2.test.mjs — Logo, otro director, acudientes de otro jardín y
 * cuentas compartidas (2026-12-15).  node tests/soporte-fase2.test.mjs
 */
import { validarLogo, validarDirector, validarNuevoJardin, NuevoJardin } from '../src/domain/entities/Jardin.js';
import * as A from '../src/domain/entities/AcudienteAutorizado.js';
import { textoHijos, buscarAcudientes, notaVinculo, avisoDocumentoDelJardin, AUTORIZADO_POR_SOPORTE } from '../src/domain/entities/Matricula.js';
import { CAMPOS_SOLO_SOPORTE } from '../src/domain/entities/Padre.js';
import { aJardines, aAutorizados, aAcudientePorAutorizar, aDirectorAgregado, aAcudienteDelJardin, aPadre } from '../src/data/dto/mappers.js';
import { JardinRepositoryImpl } from '../src/data/repositories/JardinRepositoryImpl.js';
import { AdministrarJardines } from '../src/domain/usecases/AdministrarJardines.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const falla = async (f) => { try { await f(); return null; } catch (e) { return e instanceof ValidationError ? e.message : `OTRO: ${e.message}`; } };

const enviado = [];
const api = new Proxy({}, { get: (_, metodo) => (...args) => { enviado.push([metodo, ...args]); return Promise.resolve({ success: true }); } });
const uc = new AdministrarJardines({ jardinRepository: new JardinRepositoryImpl({ apiDataSource: api }) });
const ultimo = () => JSON.stringify(enviado.at(-1));

console.log('\n── El logo ──');
for (const type of ['image/png', 'image/jpeg', 'image/webp']) check(`${type} sirve`, validarLogo({ type, size: 1000 }) === null);
for (const type of ['image/gif', 'image/svg+xml', 'application/pdf', '']) check(`"${type}" no`, validarLogo({ type, size: 1 }).includes('PNG, JPG o WebP'));
check('más de 10 MB, no', validarLogo({ type: 'image/png', size: 10 * 1024 * 1024 + 1 }).includes('10 MB'));
check('sin archivo, no', validarLogo(null) !== null);
check('y no se envía', (await falla(() => uc.ponerLogo(1, { type: 'text/html', size: 1 }))) !== null && enviado.length === 0);
check('llega la dirección del logo', aJardines({ jardines: [{ id: 1, logo: 'colegio_1.png', logo_url: 'https://x/l.png?v=1' }] })[0].logoUrl === 'https://x/l.png?v=1');

console.log('\n── Otro director ──');
const d = { nombres: ' Andrés ', apellidos: 'Mora', tipoDocumento: 'CC', documento: ' 99 ', email: 'a@x.co ', telefono: '' };
check('completo', validarDirector(d) === null);
for (const m of [{ nombres: ' ' }, { documento: '' }, { tipoDocumento: 'RC' }, { email: 'x' }]) check(`falta ${Object.keys(m)}`, typeof validarDirector({ ...d, ...m }) === 'string');
check('el alta usa las mismas reglas', validarNuevoJardin(new NuevoJardin({ nombre: 'J', director: { ...d, email: 'x', password: '12345678' } })) === validarDirector({ ...d, email: 'x' }));
await uc.agregarDirector(3, d);
check('se envía limpio y sin contraseña', ultimo() === '["agregarDirector",{"colegio_id":3,"director":{"nombres":"Andrés","apellidos":"Mora","tipo_documento":"CC","documento":"99","email":"a@x.co","telefono":""}}]', ultimo());
check('la contraseña llega del servidor', aDirectorAgregado({ director: { id: '4' }, contrasena: 'abc' }).contrasena === 'abc');

console.log('\n── Autorizar a un acudiente de otro jardín ──');
check('el documento se limpia', A.limpiarDocumento(' 79.555-123 ') === '79555123');
check('inválidos', !A.documentoValido('') && !A.documentoValido('12') && !A.documentoValido('79/555') && A.documentoValido('79.555.123'));
const n = enviado.length;
check('sin confirmar con la familia no se envía', (await falla(() => uc.autorizar(1, '79555123', false))) === A.ERROR_SIN_CONFIRMAR && enviado.length === n);
check('ni con un documento vacío', (await falla(() => uc.buscarPorDocumento(1, ' '))) === A.ERROR_DOCUMENTO && enviado.length === n);
await uc.autorizar(1, '79.555.123', true);
check('se envía confirmado', ultimo() === '["cambiarAutorizacion",{"colegio_id":1,"accion":"autorizar","documento":"79555123","confirmado":true}]', ultimo());
await uc.retirarAutorizacion(1, 9);
check('retirar', ultimo() === '["cambiarAutorizacion",{"colegio_id":1,"accion":"retirar","padre_id":9}]');
const a = aAcudientePorAutorizar({ acudiente: { id: '9', nombre: 'Jorge López', activo: true, jardines: ['Mundo'], estado: 'disponible' } });
check('se puede autorizar', a.id === 9 && A.motivoParaNoAutorizar(a, 'Arcoíris') === null && A.textoJardinesDe(a) === 'Jardín: Mundo');
check('ya es del jardín', A.motivoParaNoAutorizar({ ...a, estado: 'del_jardin' }, 'Arcoíris').includes('no necesita'));
check('ya autorizado', A.motivoParaNoAutorizar({ ...a, estado: 'autorizado' }, 'Arcoíris') === 'Ya está autorizado en Arcoíris.');
check('varios jardines o ninguno', A.textoJardinesDe({ jardines: ['A', 'B'] }) === 'Jardines: A, B' && A.textoJardinesDe({ jardines: [] }).includes('no tiene niños'));
const [l] = aAutorizados({ autorizados: [{ id: '9', nombre: 'J', autorizado_en: '2026-12-15 10:00:00', matriculado: false }] });
check('la lista', A.textoAutorizado(l) === 'Autorizado el 15 dic 2026 · Aún sin matricular aquí', A.textoAutorizado(l));
check('ya matriculado', A.textoAutorizado({ ...l, matriculado: true }).endsWith('Ya tiene niños aquí'));
check('respuesta vacía', aAutorizados(null).length === 0);

console.log('\n── La directora lo encuentra ──');
const j = aAcudienteDelJardin({ id: 9, nombres: 'Jorge', apellidos: 'López', documento: '79555123', autorizado: true, hijos: [] });
check('dice que lo autorizó soporte', textoHijos(j) === AUTORIZADO_POR_SOPORTE);
check('se encuentra por nombre y por documento', buscarAcudientes([j], 'jorge').length === 1 && buscarAcudientes([j], '79555').length === 1);
check('la nota se lee bien sin otros hijos', notaVinculo(j, 'Tomás').endsWith('y verá a Tomás.'), notaVinculo(j, 'Tomás'));
check('el aviso por documento también', avisoDocumentoDelJardin(j).texto.startsWith('Es de Jorge López. Si es'), avisoDocumentoDelJardin(j).texto);
check('uno normal sigue igual', textoHijos(aAcudienteDelJardin({ id: 1, hijos: [{ id: 1, nombre: 'Ana' }] })) === 'Acudiente de Ana');

console.log('\n── Cuenta compartida ──');
check('sólo si el servidor lo dice', aPadre({ id: 1, compartido: true }).compartido === true && aPadre({ id: 1 }).compartido === false);
check('lo que sirve para entrar', CAMPOS_SOLO_SOPORTE.join() === 'tipoDocumento,documento,email');

console.log(`\nResultado: ${ok} pasan, ${fail} fallan`);
process.exit(fail ? 1 : 0);
