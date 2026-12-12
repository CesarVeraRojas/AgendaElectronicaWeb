/**
 * directorio.test.mjs — El directorio del director (2026-12-11).
 *
 * Se ejecuta con:  node tests/directorio.test.mjs
 */
import { aAcudienteDirectorio, comoLista } from '../src/data/dto/mappers.js';
import { ordenarNinos, filtrarNinos, iniciales, colorDeNino, edad, textoEdadCorta, textoEdad, textoNacimiento,
         textoDocumento, textoGenero, sinDato, ordenarAcudientes, tituloAcudientes, textoResumenGrupo,
         numeroWhatsapp, enlaceWhatsapp, enlaceLlamar, textoIngreso, SIN_DATO, puedeRecibirMensaje, borradorParaAcudiente,
         AcudienteDirectorio } from '../src/domain/entities/Directorio.js';
import { NuevoMensaje, UsuarioMensaje } from '../src/domain/entities/Mensaje.js';
import { ConsultarDirectorio } from '../src/domain/usecases/ConsultarDirectorio.js';
import { ObtenerMenuPorRol } from '../src/domain/usecases/ObtenerMenuPorRol.js';
import { Sesion, Rol } from '../src/domain/entities/Sesion.js';
import { ValidationError } from '../src/core/errors.js';

let ok = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { ok++; console.log(`  ✅ ${n}`); } else { fail++; console.log(`  ❌ ${n} ${x}`); } };
const eq = (n, real, esperado) => check(n, JSON.stringify(real) === JSON.stringify(esperado),
                                        `→ ${JSON.stringify(real)} (esperado ${JSON.stringify(esperado)})`);
const HOY = '2026-12-11';

console.log('\n── Orden y búsqueda');
const ninos = [{ id: 3, nombres: 'Ángela', apellidos: 'Ruiz' }, { id: 1, nombres: 'Tomás', apellidos: 'Gómez' },
               { id: 2, nombres: 'andrés', apellidos: 'Pérez' }, { id: 4, nombres: 'Andrea', apellidos: 'Ramírez' }];
eq('alfabético, sin que la tilde ni la minúscula muevan a nadie', ordenarNinos(ninos).map(n => n.id), [4, 2, 3, 1]);
check('no modifica la lista original', ninos[0].id === 3);
eq('buscar "angela" encuentra a Ángela', filtrarNinos(ninos, 'angela').map(n => n.id), [3]);
eq('buscar "ANDR" encuentra a los dos', filtrarNinos(ninos, 'ANDR').map(n => n.id).sort(), [2, 4]);
eq('varias palabras: nombre y apellido', filtrarNinos(ninos, 'andrea ramir').map(n => n.id), [4]);
eq('palabras en otro orden', filtrarNinos(ninos, 'gomez tomas').map(n => n.id), [1]);
eq('vacío o espacios: todos', filtrarNinos(ninos, '   ').length, 4);
eq('sin coincidencias', filtrarNinos(ninos, 'zzz'), []);

console.log('\n── Iniciales y color');
eq('iniciales', iniciales({ nombres: 'andrea sofía', apellidos: 'Ramírez' }), 'AR');
eq('sin nombre', iniciales({ nombres: '', apellidos: '' }), '?');
check('el color es estable por id', colorDeNino(7) === colorDeNino(7) && colorDeNino(1) !== colorDeNino(2));
check('id raro no rompe', typeof colorDeNino(undefined) === 'string');

console.log('\n── Edad');
eq('4 años y 1 mes', edad('2022-10-14', HOY), { anios: 4, meses: 1 });
eq('el día del cumpleaños cuenta', edad('2022-12-11', HOY), { anios: 4, meses: 0 });
eq('un día antes, aún no', edad('2022-12-12', HOY), { anios: 3, meses: 11 });
eq('fecha futura → null', edad('2027-01-01', HOY), null);
eq('sin fecha → null', edad(null, HOY), null);
eq('corta: años', textoEdadCorta('2022-10-14', HOY), '4 años');
eq('corta: 1 año', textoEdadCorta('2025-10-01', HOY), '1 año');
eq('corta: meses de bebé', textoEdadCorta('2026-04-01', HOY), '8 meses');
eq('corta: 1 mes', textoEdadCorta('2026-11-01', HOY), '1 mes');
eq('corta: sin fecha', textoEdadCorta('', HOY), '');
eq('larga', textoEdad('2022-10-14', HOY), '4 años y 1 mes');
eq('larga exacta', textoEdad('2023-12-01', HOY), '3 años');
eq('larga con meses', textoEdad('2023-08-01', HOY), '3 años y 4 meses');
eq('nacimiento con edad', textoNacimiento('2022-10-14', HOY), '14 de octubre de 2022 (4 años y 1 mes)');
eq('nacimiento con hora (DATETIME)', textoNacimiento('2022-10-14 00:00:00', HOY), '14 de octubre de 2022 (4 años y 1 mes)');
eq('nacimiento sin fecha', textoNacimiento(null, HOY), SIN_DATO);

console.log('\n── Documento, género, datos faltantes');
eq('RC', textoDocumento('RC', '1023456789'), 'Registro civil · 1023456789');
eq('cc en minúscula', textoDocumento('cc', '52345678'), 'Cédula de ciudadanía · 52345678');
eq('tipo largo de los adultos, tal cual', textoDocumento('Cédula de Ciudadanía', '1'), 'Cédula de Ciudadanía · 1');
eq('sólo número', textoDocumento(null, '123'), '123');
eq('nada', textoDocumento('', ' '), SIN_DATO);
eq('M', textoGenero('M'), 'Masculino'); eq('F', textoGenero('f'), 'Femenino');
eq('OTRO', textoGenero('OTRO'), 'Otro'); eq('palabra vieja', textoGenero('Femenino'), 'Femenino');
eq('género vacío', textoGenero(null), SIN_DATO);
eq('sinDato vacío', sinDato('  '), SIN_DATO); eq('sinDato con valor', sinDato('x'), 'x');

console.log('\n── Acudientes');
const crudoPadres = { success: true,
    0: { id: '9', nombres: 'Carlos', apellidos: 'Ramírez', parentesco: 'Papá', tipo_documento: 'CC', documento: '80',
         telefono: '315 555 9876', email: null, direccion: 'Calle 1', is_primary_contact: '0', activo: '1', ultimo_ingreso: null },
    1: { id: '8', nombres: 'María', apellidos: 'Gómez', parentesco: 'Mamá', telefono: '3105551234', email: 'm@x.co',
         is_primary_contact: 1, ultimo_ingreso: '2026-12-10 07:15:00' } };
const acs = comoLista(crudoPadres).map(aAcudienteDirectorio);
eq('comoLista resuelve {success, 0, 1}', acs.length, 2);
check('mapea: id número, principal, activo por defecto', acs[1].id === 8 && acs[1].esPrincipal && acs[1].activo === true
      && acs[0].esPrincipal === false && acs[0].activo === true);
check('activo "0" → desactivado', aAcudienteDirectorio({ id: 1, activo: '0' }).activo === false);
eq('nombre completo', acs[1].nombreCompleto, 'María Gómez');
eq('principal primero', ordenarAcudientes(acs).map(a => a.id), [8, 9]);
const sinPrincipal = [new AcudienteDirectorio({ id: 1, nombres: 'Zoe' }), new AcudienteDirectorio({ id: 2, nombres: 'Ana' })];
eq('sin principal, por nombre', ordenarAcudientes(sinPrincipal).map(a => a.id), [2, 1]);
eq('título 1', tituloAcudientes(1), 'Acudiente (1)'); eq('título 2', tituloAcudientes(2), 'Acudientes (2)');
eq('título 0', tituloAcudientes(0), 'Acudientes (0)');
eq('resumen', textoResumenGrupo(8, 8, 'Exploradores'), '8 niños en Exploradores');
eq('resumen 1', textoResumenGrupo(1, 1, 'Bebés'), '1 niño en Bebés');
eq('resumen con búsqueda', textoResumenGrupo(8, 2, 'Exploradores'), '2 de 8 niños');

console.log('\n── WhatsApp, llamar, correo');
eq('celular con espacios', numeroWhatsapp('310 555 1234'), '573105551234');
eq('con +57', numeroWhatsapp('+57 310-555-1234'), '573105551234');
eq('con 57 pegado', numeroWhatsapp('573105551234'), '573105551234');
eq('fijo 601 → sin WhatsApp', numeroWhatsapp('601 345 6789'), null);
eq('fijo de 7 dígitos', numeroWhatsapp('3456789'), null);
eq('vacío', numeroWhatsapp(null), null);
eq('enlace wa.me', enlaceWhatsapp('3105551234'), 'https://wa.me/573105551234');
eq('enlace sin celular', enlaceWhatsapp('6013456789'), null);
eq('llamar', enlaceLlamar('310 555 1234'), 'tel:3105551234');
eq('llamar con +', enlaceLlamar('+57 310 555 1234'), 'tel:+573105551234');
eq('llamar fijo', enlaceLlamar('601 345 6789'), 'tel:6013456789');
eq('llamar muy corto', enlaceLlamar('123'), null);

console.log('\n── Botón Mensaje (mensajería de la app)');
const bor = borradorParaAcudiente(acs[1]);
check('borrador para María: un destinatario padre con su id y nombre', bor instanceof NuevoMensaje
      && bor.destinatarios.length === 1 && bor.destinatarios[0] instanceof UsuarioMensaje
      && bor.destinatarios[0].id === 8 && bor.destinatarios[0].userType === 'padre'
      && bor.destinatarios[0].displayName === 'María Gómez', JSON.stringify(bor));
check('asunto y mensaje en blanco, sin adjunto', bor.asunto === '' && bor.mensaje === '' && bor.adjunto === null);
check('en blanco no se puede enviar todavía', bor.esValido() === false);
bor.asunto = 'Reunión'; bor.mensaje = 'Hola';
check('con asunto y texto, sí', bor.esValido() === true);
check('el repositorio lo manda como destinatario_type padre', JSON.stringify(bor.destinatarios.map(d => ({ destinatario_id: d.id, destinatario_type: d.userType })))
      === '[{"destinatario_id":8,"destinatario_type":"padre"}]');
check('cuenta activa → puede recibir', puedeRecibirMensaje(acs[1]) === true);
check('sin correo también puede recibir', puedeRecibirMensaje(acs[0]) === true && acs[0].email === null);
check('cuenta desactivada → no', puedeRecibirMensaje(aAcudienteDirectorio({ id: 3, activo: '0' })) === false);
check('sin id → no', puedeRecibirMensaje({ activo: true }) === false);

console.log('\n── Último inicio de sesión');
eq('nunca', textoIngreso(null, HOY), { entro: false, texto: 'Aún no ha iniciado sesión en la app' });
eq('hoy', textoIngreso('2026-12-11 08:00:00', HOY).texto, 'Último inicio de sesión en la app: hoy');
eq('ayer', textoIngreso('2026-12-10 20:00:00', HOY).texto, 'Último inicio de sesión en la app: ayer');
eq('ayer cruzando mes', textoIngreso('2026-11-30 10:00:00', '2026-12-01').texto, 'Último inicio de sesión en la app: ayer');
eq('este año', textoIngreso('2026-10-03 10:00:00', HOY).texto, 'Último inicio de sesión en la app: 3 de octubre');
eq('otro año', textoIngreso('2025-10-03 10:00:00', HOY).texto, 'Último inicio de sesión en la app: 3 de octubre de 2025');
check('entró', textoIngreso('2026-10-03', HOY).entro === true);
eq('desactivada', textoIngreso('2026-12-10', HOY, false), { entro: false, texto: 'Cuenta desactivada por soporte' });

console.log('\n── Caso de uso');
const llamadas = [];
const caso = new ConsultarDirectorio({
    estudianteRepository: { listarPorGrupo: async (g) => { llamadas.push(['grupo', g]); return ninos; } },
    directorioRepository: { acudientesDe: async (e) => { llamadas.push(['acud', e]); return acs; } },
});
eq('niños ordenados', (await caso.ninosDelGrupo(5)).map(n => n.id), [4, 2, 3, 1]);
eq('acudientes ordenados', (await caso.acudientesDe(100)).map(a => a.id), [8, 9]);
eq('llamó con los ids', llamadas, [['grupo', 5], ['acud', 100]]);
for (const [n, f] of [['sin grupo', () => caso.ninosDelGrupo('')], ['sin niño', () => caso.acudientesDe(null)]]) {
    try { await f(); check(`${n} → error`, false); } catch (e) { check(`${n} → ValidationError`, e instanceof ValidationError); }
}

console.log('\n── Menú');
const menu = new ObtenerMenuPorRol();
const dir = new Sesion({ token: 't', userType: Rol.DIRECTOR, id: 1, colegioId: 1, nombres: 'D' });
const ops = menu.ejecutar(dir);
const iAg = ops.findIndex(o => o.ruta === 'mi-agenda'), iDir = ops.findIndex(o => o.ruta === 'directorio');
check('el director tiene Directorio justo después de Mi Agenda', iDir === iAg + 1 && ops[iDir].texto === 'Directorio'
      && ops[iDir].icono === 'contacts', JSON.stringify(ops.map(o => o.ruta)));
for (const rol of [Rol.PROFESIONAL, Rol.PADRE]) {
    const s = new Sesion({ token: 't', userType: rol, id: 1, colegioId: 1, nombres: 'X' });
    check(`${rol} no ve Directorio`, !menu.ejecutar(s).some(o => o.ruta === 'directorio'));
}

console.log(`\n${ok} bien, ${fail} mal`);
process.exit(fail ? 1 : 0);
