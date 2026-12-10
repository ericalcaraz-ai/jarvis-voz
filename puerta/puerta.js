'use strict';
/* LA PUERTA  ·  una sola aplicacion para las ocho empresas   (7-12-2026)
 * ====================================================================
 *
 * DE DONDE SALE ESTE ARCHIVO: estaba entero dentro de web/eyght/index.html. Salio aqui el dia que
 * nacio la segunda portada (KTORCE). Copiar la pagina habria sido mas rapido y habria creado dos
 * versiones de la verdad: se arregla un fallo en una, se olvida en la otra, y a los tres meses son
 * dos aplicaciones distintas sin que nadie lo haya decidido.
 *
 * QUE ES ESTO. La puerta de entrada. Eric lo decidio asi: "lo suyo seria que todo estuviera desde
 * el mismo sitio, todo centralizado... Luego, en ese mismo web, entraria un empleado con su correo,
 * tendria acceso a su zona privada... cuando entran con su correo, les deriva directamente a
 * Lanette, a Futurey, a la 4". Y despues: "montalo asi".
 *
 * UNA aplicacion, no ocho. Ocho serian ocho copias del mismo codigo que se separan solas y ocho
 * sistemas de claves, o sea ocho sitios por donde se puede escapar una nomina. Que un empleado no vea la
 * marca EYGHT no necesita otra aplicacion: necesita que la aplicacion sepa quien ha entrado. UN
 * SOLO CODIGO, OCHO CARAS: el nombre, el color y las puertas los pone quien entra.
 *
 * ENTONCES, POR QUE HAY UNA CARPETA POR EMPRESA (web/eyght/, web/ktorce/)? Por una sola razon, y
 * conviene no confundirla con lo de arriba: EL ICONO QUE SE QUEDA EN EL MOVIL lo decide la
 * direccion por la que se instalo, no quien entra despues. Cada carpeta es una PORTADA: un titulo,
 * un color y un icono, veinte lineas. El codigo -- este archivo, los estilos y la configuracion --
 * es uno solo y vive en web/puerta/.
 *
 * POR QUE ESTA FUERA DE GOOGLE, que es la pregunta que hizo Eric. Dos motivos comprobados, no
 * supuestos:
 *   1. Apps Script sirve sus paginas dentro de un marco cerrado (un iframe con sandbox). Ahi el
 *      microfono esta bloqueado: probado, no es una teoria.
 *   2. Dentro de Apps Script la identidad va por enlace privado, y UN ENLACE NO ES UNA CONTRASEÑA:
 *      se reenvia por WhatsApp y sigue funcionando. Para fichar pasa; para una nomina no.
 * Asi que la cara va aqui y Google se queda debajo de motor, con los datos y los agentes.
 *
 * LO QUE NO HACE ESTA PAGINA, A PROPOSITO: NO decide quien ve que. Eso lo decide el servidor
 * (identidad.js en el proyecto del portal), que comprueba el token con Google y contesta. Si la
 * decision se tomara aqui, cualquiera podria cambiarla desde el navegador en diez segundos. Esta
 * pagina solo PINTA lo que el servidor le manda, y lo que no le manden no existe.
 *
 * PORTABILIDAD: .html, .css y .js que se abren solos. Lo unico de fuera es el boton de Google, que
 * es un estandar y se cambia por otro sin tocar lo demas.
 */

/* La portada que ha abierto el usuario. La pone cada index.html antes de cargar esto. Si falta,
   se entra igual con la cara de EYGHT: una portada mal escrita no deja a nadie fuera. */
var PORTADA = window.PUERTA_DE || { nombre: 'EYGHT', sello: '8', color: '#1F2A24' };

/* LO QUE CADA PUERTA ES, Y SI EXISTE YA.
 *
 * El "existe" NO ES DECORACION: es lo que evita prometer lo que no hay. Una puerta que lleva a una
 * pantalla vacia es peor que una puerta que dice "todavia no", porque la primera parece un fallo y
 * la segunda es la verdad. Cuando una se construya, se cambia aqui su "donde" y se pone existe en
 * true, y se enciende sola para quien tenga esa puerta.
 *
 * Las direcciones van desde la carpeta de la portada (web/eyght/, web/ktorce/...), por eso el ../ */
var PUERTAS = {
  jarvis:            { que: 'Hablar con Jarvis',        de: 'Obras, cortes, pedidos, agenda y correo', donde: '../jarvis_voz.html', existe: true },
  torre:             { que: 'La torre',                 de: 'Las ocho plantas y el estado de cada empresa', existe: false },
  obras:             { que: 'Obras y presupuestos',     de: 'Lo que hay en marcha', existe: false },
  facturas:          { que: 'Facturas',                 de: 'Cobros y pagos', existe: false },
  pedidos:           { que: 'Pedidos a proveedores',    de: 'Equip, Jualmi, Almar, Monso, Elastron', existe: false },
  personal:          { que: 'Personal',                 de: 'Fichajes, vacaciones y nominas de todos', existe: false },
  tareas:            { que: 'Tareas',                   de: 'Reparto del trabajo', existe: false },
  agenda:            { que: 'Agenda',                   de: 'Visitas y montajes', existe: false },
  fichajes_todos:    { que: 'Fichajes de todos',        de: 'Quien ha entrado y cuando', existe: false },
  vacaciones_todas:  { que: 'Vacaciones de todos',      de: 'Pedidas y aprobadas', existe: false },
  nominas_todas:     { que: 'Nominas',                  de: 'De todas las empresas', existe: false },
  accesos:           { que: 'Accesos',                  de: 'Quien entra, a que empresa y con que papel', donde: '../accesos/', existe: true },
  mi_ficha:          { que: 'Fichar',                   de: 'Entrada y salida de hoy', existe: false },
  mi_parte:          { que: 'Mi trabajo de hoy',        de: 'Lo que me toca', existe: false },
  mis_vacaciones:    { que: 'Mis vacaciones',           de: 'Pedir y ver las que me quedan', existe: false },
  mis_nominas:       { que: 'Mis nominas',              de: 'Descargarlas', existe: false }
};

function $(id) { return document.getElementById(id); }

/* El cuerpo de la pagina lo escribe este archivo, no cada portada. Si lo escribiera cada portada,
   un cambio aqui habria que repetirlo ocho veces y la octava se olvidaria. */
function monta() {
  var sitio = $('app');
  if (!sitio) return false;
  sitio.innerHTML =
    '<div class="centro">' +
      '<img class="marca" id="marca" alt="" hidden>' +
      '<div class="sello" id="sello"></div>' +
      '<h1 id="titulo"></h1>' +
      '<p class="bajo" id="bajo">Entra con tu correo de trabajo.</p>' +

      '<div class="tarjeta" id="entrar">' +
        '<div id="botonGoogle"></div>' +
        '<p class="bajo" style="margin:14px 0 0">' +
          'Se entra con el correo para que cada uno vea solo lo suyo. Nadie ve las cosas de otro.' +
        '</p>' +
      '</div>' +

      '<div id="dentro" hidden>' +
        '<div id="puertas"></div>' +
        '<p class="pie"><span id="quien"></span> · ' +
          '<button class="salir" id="salir" type="button">Salir</button></p>' +
      '</div>' +

      '<div class="tarjeta" id="problema" hidden><p class="aviso" id="problemaTexto"></p></div>' +
    '</div>';
  caraDe(PORTADA);
  return true;
}

/* Pone la cara de una empresa: nombre, color y sello. Se usa dos veces: al abrir (la portada) y al
   entrar (lo que diga el servidor, que manda sobre la portada). */
function caraDe(e) {
  var sello = $('sello');
  document.documentElement.style.setProperty('--marca', e.color || '#1F2A24');
  $('titulo').textContent = e.nombre || 'EYGHT';
  document.title = e.nombre || 'EYGHT';
  var tema = document.querySelector('meta[name="theme-color"]');
  if (tema && e.color) tema.setAttribute('content', e.color);

  /* LA MARCA ENTERA, SI LA EMPRESA LA TIENE (10-12-2026). Eric paso el logo horizontal de
     KTORCE, el que ya lleva el nombre escrito dentro. Cuando hay logo asi, poner ademas el
     sello cuadrado y un <h1> que diga KTORCE es decir la misma palabra tres veces: se enseña
     el logo y se esconden los otros dos. El nombre no se pierde, va en el alt de la imagen y
     en el titulo de la pestaña, que es donde lo buscan quien no ve la pantalla y el movil.

     NO ES OBLIGATORIO. Una empresa sin logo horizontal (EYGHT hoy, y las cinco plantas vacias)
     sigue viendo sello + titulo sin tocar nada. Y si la imagen no carga, vuelven los dos: una
     portada sin nombre no es una portada.

     Y SE DESHACE AL ENTRAR. Esta funcion se llama dos veces, y la segunda con lo que diga el
     servidor. Si alli hay otra empresa sin marca, hay que volver a enseñar el sello: por eso
     cada rama apaga lo de la otra en vez de solo encender lo suyo. */
  var marca = $('marca'), titulo = $('titulo');
  if (e.marca) {
    marca.alt = e.nombre || '';
    marca.onerror = function () {
      marca.hidden = true; sello.hidden = false; titulo.hidden = false;
    };
    marca.src = e.marca;
    marca.hidden = false; sello.hidden = true; titulo.hidden = true;
  } else {
    marca.hidden = true; sello.hidden = false; titulo.hidden = false;
  }

  if (e.logo) {
    sello.textContent = '';
    var img = document.createElement('img');
    img.alt = '';
    /* si el logo no carga, no se queda un hueco: vuelve la letra */
    img.onerror = function () { sello.textContent = inicial(e); };
    img.src = e.logo;
    sello.appendChild(img);
  } else {
    sello.textContent = inicial(e);
  }
}
function inicial(e) {
  return String(e.sello || e.clave || e.nombre || 'E').charAt(0).toUpperCase();
}

function problema(texto) {
  $('problemaTexto').textContent = texto;
  $('problema').hidden = false;
}

function pinta(yo) {
  /* LA MARCA LA PONE EL SERVIDOR, no esta pagina. Si la pusiera la pagina, habria que tocarla cada
     vez que naciera una empresa, y hay cinco plantas vacias esperando.
     La portada solo manda ANTES de entrar: una vez dentro pesa mas quien eres que por donde has
     entrado. Asi, si un empleado abre la puerta de EYGHT por un enlace suelto, ve su empresa igual. */
  var e = yo.empresa || {};
  /* Si el servidor no manda logo y es LA MISMA empresa por la que se ha entrado, se queda el de
     la portada. Sin esto el sello bajaba de monograma a letra justo al entrar, que parece que algo
     se ha roto. Si es OTRA empresa no se le pone el logo ajeno: antes una letra que una mentira. */
  if (!e.logo && PORTADA.logo && PORTADA.clave &&
      String(e.clave || '').toLowerCase() === String(PORTADA.clave).toLowerCase()) {
    e = Object.assign({}, e, { logo: PORTADA.logo });
  }
  caraDe(e);
  $('bajo').textContent = yo.nombre ? ('Hola, ' + yo.nombre + '.') : '';

  var h = '';
  var puertas = yo.puertas || [];
  for (var i = 0; i < puertas.length; i++) {
    var p = PUERTAS[puertas[i]];
    if (!p) continue;                      // una puerta que el servidor nombra y aqui no existe: no se inventa
    h += '<button class="puerta" type="button"' +
         (p.existe ? ' data-donde="' + p.donde + '"' : ' disabled') + '>' +
         p.que + (p.existe ? '' : ' <span style="color:var(--gris)">· todavia no</span>') +
         '<small>' + p.de + '</small></button>';
  }
  $('puertas').innerHTML = h || '<p class="bajo">Todavia no tienes nada aqui dentro.</p>';
  var botones = $('puertas').querySelectorAll('button[data-donde]');
  for (var j = 0; j < botones.length; j++) {
    botones[j].onclick = function () { location.href = this.getAttribute('data-donde'); };
  }

  $('quien').textContent = yo.correo || '';
  $('entrar').hidden = true;
  $('dentro').hidden = false;
}

/* SE LE PREGUNTA AL SERVIDOR QUIEN ES, no se lee el token aqui. Un token se puede leer en el
   navegador sin comprobar nada, y entonces cualquiera se inventa uno y se pinta la pantalla del
   jefe. Quien decide es el servidor, que lo comprueba contra Google. */
function preguntaQuienSoy(token) {
  $('problema').hidden = true;
  if (!window.CONFIG || !CONFIG.PORTAL) {
    problema('Falta configurar la direccion del portal en config.js.');
    return;
  }
  fetch(CONFIG.PORTAL, {
    method: 'POST',
    /* Texto llano a proposito: con cualquier otro tipo el navegador pide permiso antes
       (preflight) y Apps Script no sabe contestar a eso. */
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ que: 'quien_soy', token: token })
  })
    .then(function (r) { return r.json(); })
    .then(function (yo) {
      if (!yo || !yo.ok) {
        problema((yo && yo.dilo) || 'No he podido comprobar quien eres.');
        return;
      }
      pinta(yo);
      /* NO SE GUARDA NADA EN EL NAVEGADOR. Ni el token ni quien eres. Se vuelve a entrar y se
         vuelve a preguntar: es un toque mas y a cambio no queda nada en un movil que se puede
         perder o prestar. */
    })
    .catch(function (e) {
      problema('No he podido hablar con el servidor: ' + (e.message || e));
    });
}

function salir() {
  try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) {}
  location.reload();
}

function arranca() {
  if (!monta()) return;
  $('salir').onclick = salir;

  if (!window.CONFIG || !CONFIG.ID_CLIENTE) {
    /* SIN CONFIGURAR NO SE ABRE LA PUERTA, y se dice por que. Un portero sin instrucciones no
       deja la puerta abierta: la deja cerrada y avisa. */
    problema('Todavia no esta configurada la entrada con Google. Eric tiene que crear el ID de ' +
             'cliente en su cuenta de Google y ponerlo en config.js. Mientras, no entra nadie.');
    $('entrar').hidden = true;
    return;
  }
  if (!window.google || !google.accounts || !google.accounts.id) {
    problema('No se ha podido cargar el boton de Google. Si no hay internet, no se puede entrar.');
    return;
  }
  google.accounts.id.initialize({
    client_id: CONFIG.ID_CLIENTE,
    callback: function (r) { preguntaQuienSoy(r && r.credential); }
  });
  google.accounts.id.renderButton($('botonGoogle'),
    { theme: 'filled_black', size: 'large', text: 'signin_with', locale: 'es', width: 260 });
}

/* El boton de Google se carga aparte y puede tardar o no llegar. Se espera a que cargue la pagina
   y se arranca; si Google no esta, se dice y no se queda la pantalla en blanco. */
window.addEventListener('load', function () { setTimeout(arranca, 0); });
