/**
 * seguridad.test.mjs — Fase 3 de soporte (2026-12-28): cambiar mi contraseña,
 * pausa por intentos fallidos, historial y corregir una cuenta compartida.
 *
 * Se ejecuta con:  node tests/seguridad.test.mjs
 */
import { readFileSync } from 'node:fs';
import { reglasContrasena, validarCambioContrasena, textoSesionesCerradas } from '../src/domain/entities/Contrasena.js';
import { ACCIONES, GRUPOS_ACCIONES, AnotacionSoporte, queHizo, aQuien, horaDe, tituloDelDia, porDias } from '../src/domain/entities/HistorialSoporte.js';
import { Cuenta, textoPausa, sePuedeCorregir, cambiosDeCuenta, validarCorreccion, nombreTipoDocumento } from '../src/domain/entities/Cuenta.js';
import { aCuentas, aHistorialSoporte, aCuentaPorCorregir } from '../src/data/dto/mappers.js';
import { AtenderCuentas } from '../src/domain/usecases/AtenderCuentas.js';
import { CambiarMiContrasena } from '../src/domain/usecases/CambiarMiContrasena.js';
import { CuentaRepositoryImpl } from '../src/data/repositories/CuentaRepositoryImpl.js';
import { AuthRepositoryImpl } from '../src/data/repositories/AuthRepositoryImpl.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const falla = async (f) => { try { await f(); return null; } catch (e) { return e; } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

console.log('\n── Las reglas de la contraseña ──');
check('vacía: nada cumple', igual(reglasContrasena('', ''), { largo: false, mezcla: false, iguales: false }));
check('8 con letra y número', igual(reglasContrasena('girasol7', 'girasol7'), { largo: true, mezcla: true, iguales: true }));
check('7 no llega', !reglasContrasena('giraso7', '').largo);
check('sólo letras o sólo números, no', !reglasContrasena('girasoles').mezcla && !reglasContrasena('12345678').mezcla);
check('la ñ es letra', reglasContrasena('ñ1234567').mezcla);
const v = (actual, nueva, repetida = nueva) => validarCambioContrasena({ actual, nueva, repetida });
check('sirve', v('vieja', 'girasol 2027') === null);
check('sin la actual', v('', 'girasol7') === 'Escriba su contraseña actual.');
check('corta', v('x', 'gir7') === 'La contraseña nueva debe tener al menos 8 caracteres.');
check('sin número', v('x', 'girasoles') === 'La contraseña nueva debe tener al menos una letra y un número.');
check('demasiado larga', v('x', 'a1'.repeat(40)) === 'La contraseña nueva es demasiado larga.');
check('no coinciden', v('x', 'girasol7', 'girasol8') === 'Las dos contraseñas nuevas no son iguales.');
check('la misma de antes', v('girasol7', 'girasol7') === 'La contraseña nueva debe ser distinta de la actual.');
check('sesiones cerradas, con plurales', textoSesionesCerradas(0).startsWith('No había') && textoSesionesCerradas(1).includes('la sesión') && textoSesionesCerradas(2).includes('las 2 sesiones'));
const php = readFileSync(new URL('../../../archivos APP/cambiar_mi_contrasena.php', import.meta.url), 'utf8');
for (const t of [v('', 'a'), v('x', 'gir7'), v('x', 'girasoles'), v('x', 'a1'.repeat(40)), v('girasol7', 'girasol7')])
    check(`el servidor dice lo mismo: "${t.slice(0, 40)}…"`, php.includes(t));

console.log('\n── El caso de uso ──');
const enviado = [];
const cambiar = new CambiarMiContrasena({ authRepository: new AuthRepositoryImpl({ apiDataSource: {
    async cambiarMiContrasena(...a) { enviado.push(a); return { sesiones_cerradas: '2' }; } } }) });
check('si algo no sirve, no se envía', await falla(() => cambiar.ejecutar({ actual: 'x', nueva: 'a', repetida: 'a' })) instanceof ValidationError && !enviado.length);
const r = await cambiar.ejecutar({ actual: ' vieja ', nueva: 'girasol 7', repetida: 'girasol 7' });
check('se envían tal cual, sin recortar espacios', igual(enviado, [[' vieja ', 'girasol 7']]) && r.sesionesCerradas === 2);

console.log('\n── La pausa en Usuarios ──');
const lista = aCuentas({ usuarios: [
    { tipo: 'padre', id: 7, nombre: 'María', jardines: [{ id: 1, nombre: 'A' }], pausa: { minutos: '11', hora: '3:25 p. m.' } },
    { tipo: 'padre', id: 9, nombre: 'Mariana', jardines: [{ id: 1, nombre: 'A' }, { id: 2, nombre: 'B' }], pausa: null },
    { tipo: 'director', id: 1, nombre: 'Lucía', jardines: [{ id: 1, nombre: 'A' }] }] }).cuentas;
check('en pausa', textoPausa(lista[0]) === 'Podrá entrar de nuevo a las 3:25 p. m. (faltan 11 minutos).');
check('un minuto, en singular', textoPausa(new Cuenta({ pausa: { minutos: 1, hora: '3:25 p. m.' } })).includes('(falta 1 minuto)'));
check('sin pausa, o con un servidor que aún no la manda', lista[1].pausa === null && lista[2].pausa === null);
check('sólo se corrige la cuenta de dos jardines', igual(lista.map(sePuedeCorregir), [false, true, false]));

console.log('\n── Corregir correo o documento ──');
const cuenta = aCuentaPorCorregir({ cuenta: { id: '9', nombre: 'Mariana Gómez', email: 'mariana@ejemplo.co', tipo_documento: 'CC', documento_final: '123', jardines: ['A', 'B'] } });
check('el mapeo', cuenta.id === 9 && cuenta.documentoFinal === '123' && cuenta.jardines.length === 2 && aCuentaPorCorregir(null).jardines.length === 0);
const nada = { email: '', tipoDocumento: '', documento: '' };
check('nada escrito', validarCorreccion(cuenta, nada) === 'Escriba el dato que quiere corregir.');
check('lo mismo que ya tiene no es un cambio', validarCorreccion(cuenta, { ...nada, email: 'MARIANA@ejemplo.co', tipoDocumento: 'CC' }) !== null);
check('correo o documento mal escritos', validarCorreccion(cuenta, { ...nada, email: 'mariana' }) === 'El correo nuevo no es válido.' && validarCorreccion(cuenta, { ...nada, documento: '79.555' }).includes('sin puntos'));
check('lo que se muestra al confirmar', igual(cambiosDeCuenta(cuenta, { email: 'Mariana@Ejemplo.com', tipoDocumento: 'CE', documento: '456' }).map(c => [c.antes, c.ahora]),
    [['mariana@ejemplo.co', 'mariana@ejemplo.com'], ['Cédula de ciudadanía', 'Cédula de extranjería'], ['Termina en 123', '456']]));
check('un tipo antiguo se muestra como está', nombreTipoDocumento('Cédula de Ciudadanía') === 'Cédula de Ciudadanía' && nombreTipoDocumento('') === 'Documento');
const llamadas = [];
const api = { async corregirCuenta(c) { llamadas.push(c); return { message: 'Listo' }; }, async getHistorialSoporte(f) { llamadas.push(f); return { historial: [] }; },
              async desbloquearCuenta(...a) { llamadas.push(a); } };
const casos = new AtenderCuentas({ cuentaRepository: new CuentaRepositoryImpl({ apiDataSource: api }) });
const nuevo = { ...nada, email: 'm@e.com' };
check('sin confirmar con la familia no se envía', (await falla(() => casos.corregir(cuenta, nuevo, false)))?.message === 'Confirme primero con la familia el dato correcto.' && !llamadas.length);
await casos.corregir(cuenta, nuevo, true);
check('se envía lo escrito', igual(llamadas[0], { id: 9, email: 'm@e.com', tipo_documento: '', documento: '', confirmado: true }));
await casos.desbloquear(lista[0]);
check('desbloquear', igual(llamadas[1], ['padre', 7]));

console.log('\n── El historial ──');
const comun = readFileSync(new URL('../../../archivos APP/soporte_comun.php', import.meta.url), 'utf8');
const bloque = comun.slice(comun.indexOf('function soporte_grupos_de_acciones'), comun.indexOf('function soporte_colegios_de'));
const enPhp = [...bloque.matchAll(/'([a-z]+_[a-z]+)'/g)].map(m => m[1]).sort();
check('toda acción del servidor tiene su texto aquí', enPhp.length === 16 && igual(enPhp, Object.keys(ACCIONES).sort()), JSON.stringify(enPhp));
check('y los filtros son los mismos', GRUPOS_ACCIONES.filter(g => g.valor).every(g => bloque.includes(`'${g.valor}'`)));
const h = aHistorialSoporte({ hoy: '2026-12-28', hay_mas: true, historial: [
    { id: '9', soporte_nombre: 'Sara', accion: 'desbloquear_cuenta', jardines: 'Arcoíris', persona_tipo: 'padre', persona_nombre: 'María Gómez', creado_en: '2026-12-28 15:14:00' },
    { id: 8, soporte_nombre: 'Sara', accion: 'nota_jardin', jardines: 'Arcoíris', creado_en: '2026-12-28 00:05:00' },
    { id: 7, soporte_nombre: 'Sara', accion: 'algo_nuevo', creado_en: '2025-12-15 12:00:00' }] });
const [a, b, c] = h.anotaciones;
check('el mapeo', a instanceof AnotacionSoporte && a.id === 9 && h.hayMas && h.hoy === '2026-12-28' && aHistorialSoporte(null).anotaciones.length === 0);
check('a quién', aQuien(a) === 'María Gómez, acudiente · Arcoíris' && aQuien(b) === 'Arcoíris' && aQuien(c) === '');
check('las horas', horaDe(a.cuando) === '3:14 p. m.' && horaDe(b.cuando) === '12:05 a. m.' && horaDe(c.cuando) === '12:00 p. m.');
check('una acción desconocida no rompe nada', queHizo(c).texto === 'Otra acción');
check('separado por días', igual(porDias(h.anotaciones).map(d => [d.dia, d.anotaciones.length]), [['2026-12-28', 2], ['2025-12-15', 1]]));
check('los títulos', tituloDelDia('2026-12-28', h.hoy) === 'Hoy, lunes 28 de diciembre' && tituloDelDia('2026-12-27', h.hoy) === 'Ayer, domingo 27 de diciembre'
    && tituloDelDia('2026-12-22', h.hoy) === 'Martes 22 de diciembre' && tituloDelDia('2025-12-15', h.hoy) === 'Lunes 15 de diciembre de 2025');
await casos.historial({ colegioId: 3, dias: 30, grupo: '', antes: null });
check('los filtros vacíos no se mandan', igual(llamadas[2], { colegio_id: 3, dias: 30, grupo: null, antes: null }));

console.log(`\nResultado: ${ok} pasan, ${fail} fallan`);
process.exit(fail ? 1 : 0);
