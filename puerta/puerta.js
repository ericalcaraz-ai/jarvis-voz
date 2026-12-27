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
 *
 * ---------------------------------------------------------------------------------------------
 * UN SOLO LOGIN, Y LAS PANTALLAS DENTRO (11-12-2026)
 *
 * Hasta hoy cada pantalla era una pagina aparte (accesos/index.html) y cada pagina VOLVIA A PEDIR
 * EL LOGIN DE GOOGLE. O sea: entrabas en la puerta, pulsabas Accesos, y entrabas otra vez. Para un
 * encargado a pie de obra, con el movil en una mano, eso es la diferencia entre usar la aplicacion
 * y no usarla. Y cada pantalla nueva repetia por tercera y cuarta vez el mismo codigo de entrar,
 * pedir y pintar.
 *
 * Desde hoy las pantallas son VISTAS de esta misma aplicacion: se entra UNA vez, el carnet se
 * queda en memoria mientras la pagina este abierta, y abrir una pantalla no recarga nada.
 *
 * Como se navega: por el trocito que va detras de # en la direccion (#agenda). Eso da gratis dos
 * cosas que habria que programar a mano: el boton ATRAS del movil vuelve al menu, y una pantalla
 * se puede guardar en favoritos. Si se recarga con #agenda y ya no hay carnet, se pide entrar y
 * despues se abre la pantalla que se pedia, no el menu: el sitio al que ibas no se pierde.
 *
 * EL CARNET NO SE GUARDA EN EL MOVIL. Sigue sin tocarse localStorage ni cookies: vive en una
 * variable y se pierde al cerrar. Un movil se presta y se pierde.
 */

/* La portada que ha abierto el usuario. La pone cada index.html antes de cargar esto. Si falta,
   se entra igual con la cara de EYGHT: una portada mal escrita no deja a nadie fuera. */
var PORTADA = window.PUERTA_DE || { nombre: 'EYGHT', sello: '8', color: '#1F2A24' };

/* El carnet de quien ha entrado y lo que el servidor contesto de el. SOLO EN MEMORIA, a proposito. */
var TOKEN = '';
var YO = null;
/* En que empresa estoy ahora, de las que se eligen en la torre. null = la que diga el servidor al
   entrar (EYGHT para el jefe, la suya para un empleado). Vive aqui arriba, con TOKEN y YO, porque
   `pide()` la manda en cada peticion y queda mas claro que buscarla en mitad del archivo. */
var ESTOY_EN = null;

/* LO QUE CADA PUERTA ES, Y SI EXISTE YA.
 *
 * El "existe" NO ES DECORACION: es lo que evita prometer lo que no hay. Una puerta que lleva a una
 * pantalla vacia es peor que una puerta que dice "todavia no", porque la primera parece un fallo y
 * la segunda es la verdad. Cuando una se construya, se cambia aqui su "donde" y se pone existe en
 * true, y se enciende sola para quien tenga esa puerta.
 *
 * Hay dos maneras de que una puerta lleve a algun sitio:
 *   - `vista`: una pantalla DE ESTA MISMA aplicacion (no recarga, no vuelve a pedir el login). Es
 *     la buena, y la que se usa de ahora en adelante.
 *   - `donde`: una direccion aparte, para lo que no es una pantalla del portal (Jarvis por voz,
 *     que es otra cosa) o para lo que todavia no se ha traido dentro.
 *
 * Las direcciones van desde la carpeta de la portada (web/eyght/, web/ktorce/...), por eso el ../
 *
 * EL COLOR Y EL DIBUJO (13-12-2026) son parte de la puerta, no adorno: en el movil se busca por
 * color y por forma antes que por el rotulo. `tono` es una variable de puerta.css -una por sitio-
 * y `icono` el nombre de un trazo de los de abajo. Una puerta sin tono sale en madera, que es el
 * acento de la casa, y sin icono sale sin dibujo: ninguna de las dos cosas la rompe. */
var ICONOS = {
  /* Trazos simples, del mismo grosor y sin relleno: en 19 pixeles un dibujo detallado es una
     mancha. Cada uno dice lo que hay detras, no una metafora. */
  casa:     '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/>',
  papel:    '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
  caja:     '<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="m3 7.5 9 4.5 9-4.5"/><path d="M12 12v9"/>',
  lista:    '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  calendario:'<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  gente:    '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.5a3.2 3.2 0 0 1 0 6"/><path d="M18 14.8c2 .7 3.5 2.6 3.5 5.2"/>',
  mesa:     '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M2 20.5h20M9 16.5v4M15 16.5v4"/>',
  torre:    '<path d="M6 21V7l6-4 6 4v14"/><path d="M6 11h12M6 16h12"/><path d="M10.5 21v-3h3v3"/>',
  reloj:    '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.2 2"/>',
  sol:      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
  euro:     '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 9a4.5 4.5 0 0 0-6.6 2"/><path d="M15.5 15a4.5 4.5 0 0 1-6.6-2"/><path d="M7 11h6M7 13.5h6"/>',
  llave:    '<circle cx="8" cy="12" r="3.5"/><path d="M11.5 12H21l-2 2.5M17 12v2.5"/>',
  robot:    '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4.5M9 13h.01M15 13h.01M9.5 16h5"/>'
};
var PUERTAS = {
  /* LA CHARLA, YA DENTRO (12-12-2026). Antes esto sacaba a otra pagina (`donde`), que es justo
     lo que Eric no queria: "todo en un mismo sitio". Ahora es una pantalla mas.
     La pagina de voz NO se borra: sigue siendo la que habla y escucha de verdad en el coche, y
     hasta que eso este aqui dentro, se entra a ella desde esta misma pantalla. */
  /* SIN LETRA PEQUEÑA, Y ES A PROPOSITO (16-12-2026). Aqui ponia "Obras, cortes, pedidos, agenda
     y correo", y Eric lo quito al ver la pantalla con ojos de trabajador: *"que a un trabajador
     le digas que el orbe sabe de obras pedidos, cortes, agenda etc, el no lo tiene que usar para
     eso"*, y luego, por telefono, *"elimina ese texto y ya esta"*.
     NO SE HA PUESTO OTRA FRASE EN SU LUGAR, aunque tocaba la tentacion: el dijo eliminar, no
     cambiar, y cualquier frase que escribiera yo volveria a prometer algo en su nombre. Si algun
     dia quiere una, el ha dicho por donde va -*"para que le pregunte cualquier cosa, pero de las
     que le interesan a el, su nomina, etc... o para dejar escritas dudas o preguntas para mejorar
     la app"*-, pero eso se le pregunta antes de escribirlo.
     La tarjeta sabe quedarse sin letra pequeña: `ficha()` no pinta el hueco si no hay texto. */
  jarvis:            { que: 'Hablar con EYWA',          vista: 'jarvis', existe: true },
  torre:             { que: 'La torre',                 de: 'Las ocho plantas y el estado de cada empresa', vista: 'torre', existe: true, tono: 'cGente', icono: 'torre' },
  agentes:           { que: 'Los agentes',              de: 'Quien trabaja de noche y si alguno se ha caido', vista: 'agentes', existe: true, tono: 'cJarvis', icono: 'robot' },
  /* TU MESA (13-12-2026). Traida del panel, donde se llamaba "La mesa de Eric". Aqui se llama
     "Tu mesa" porque la app habla de tu a quien entra, y el nombre propio sobra cuando la
     pantalla solo la ve el. */
  mesa:              { que: 'Tu mesa',                  de: 'Documentos que esperan que decidas tu', vista: 'mesa', existe: true, tono: 'cMesa', icono: 'mesa' },
  obras:             { que: 'Obras',                    de: 'Lo que hay en marcha y lo que falta', vista: 'obras', existe: true, tono: 'cObras', icono: 'casa' },
  facturas:          { que: 'Facturas',                 de: 'Lo que falta por cobrar y por pagar', vista: 'facturas', existe: true, tono: 'cFacturas', icono: 'euro' },
  pedidos:           { que: 'Pedidos',                 de: 'Lo que se ha pedido a cada proveedor', vista: 'pedidos', existe: true, tono: 'cPedidos', icono: 'caja' },
  /* Decia "Fichajes, vacaciones y nominas de todos" (15-12-2026). Las nominas se quitaron del
     texto porque NO van a estar: el LEEME de la hoja de Personal dice desde el 5-12 que Jarvis no
     tiene herramienta para leerlas, y eso no es un pendiente, es una decision tomada. Es el mismo
     arreglo que se le hizo a "Mis vacaciones": un menu que promete lo que no hay se paga caro.
     Y lo que queda, los fichajes y las vacaciones de todos, YA tiene cada uno su pantalla, asi
     que esta no los repite: Eric eligio que enseñara EL DIA DE HOY de toda la gente junta, que es
     lo unico que no se ve en ninguna otra parte. Por eso ya esta encendida. */
  personal:          { que: 'Personal',                 de: 'La gente, de un vistazo', vista: 'personal', existe: true, tono: 'cGente', icono: 'gente' },
  tareas:            { que: 'Tareas',                   de: 'Lo que hay que hacer', vista: 'tareas', existe: true, tono: 'cTareas', icono: 'lista' },
  agenda:            { que: 'Agenda',                   de: 'Visitas y montajes', vista: 'agenda', existe: true, tono: 'cAgenda', icono: 'calendario' },
  /* SE LLAMABAN "Fichajes de todos" y "Vacaciones de todos" hasta el 26-12-2026. Eric, viendo el
     menu en el movil: *"Tb quita lo de de todos de fichaje y vacaciones"*. No se confunden con las
     suyas: las suyas se llaman "Fichar" y "Mis vacaciones", y el "Mis" ya dice de quien son. */
  fichajes_todos:    { que: 'Fichajes',                 de: 'Quien ha entrado y cuando', vista: 'fichajes', existe: true, tono: 'cAgenda', icono: 'reloj' },
  vacaciones_todas:  { que: 'Vacaciones',               de: 'Aprobar lo que esperan respuesta', vista: 'vacaciones', existe: true, tono: 'cObras', icono: 'sol' },
  nominas_todas:     { que: 'Nominas',                  de: 'De todas las empresas', existe: false, tono: 'cFacturas', icono: 'papel' },
  accesos:           { que: 'Accesos',                  de: 'Quien entra, a que empresa y con que papel', vista: 'accesos', existe: true, tono: 'cGente', icono: 'llave' },
  mi_ficha:          { que: 'Fichar',                   de: 'Entrada y salida de hoy', vista: 'ficha', existe: true, tono: 'cAgenda', icono: 'reloj' },
  /* Decia "Lo que me toca" y ahora dice las dos cosas que se hacen aqui (16-12-2026). Eric:
     *"mi trabajo de hoy deberia ser solo para marcar lo que esta hecho, lo que falta, comentarios
     sobre los trabajos realizados"*. Contarlo no es un extra escondido dentro: es la mitad de
     para lo que sirve la pantalla, y si el menu no lo dice, nadie entra a contar nada. */
  mi_parte:          { que: 'Mi trabajo de hoy',        de: 'Marcar lo hecho y contar como fue', vista: 'mi_parte', existe: true, tono: 'cTareas', icono: 'lista' },
  /* ESTE TEXTO HA IDO Y VUELTO, y queda contado porque es la regla de la casa en pequeño. El
     14-12 decia "Pedir y ver las que me quedan" y se CAMBIO a "Los dias que has pedido", porque
     ninguna de las dos cosas era verdad todavia: un menu que promete lo que no hay se paga caro,
     la gente entra, no lo encuentra y deja de fiarse del resto. El 18-12-2026 ya es verdad -se
     piden desde aqui y la hoja tiene los dias al año-, asi que el texto vuelve a prometerlo. */
  mis_vacaciones:    { que: 'Mis vacaciones',           de: 'Pedirlas y ver las que te quedan', vista: 'mis_vacaciones', existe: true, tono: 'cObras', icono: 'sol' },
  mis_nominas:       { que: 'Mis nominas',              de: 'Descargarlas', existe: false, tono: 'cFacturas', icono: 'papel' }
};

function $(id) { return document.getElementById(id); }

/* Hablar con el servidor. Una sola funcion para toda la aplicacion: antes cada pantalla tenia su
   copia, y una copia es un sitio donde arreglar el mismo fallo dos veces. */
function pide(que, extra, cuando) {
  var cuerpo = { que: que, token: TOKEN };
  /* LA EMPRESA QUE SE ESTA MIRANDO va en TODAS las peticiones (14-12-2026). Desde que se elige
     empresa en la torre, el servidor tiene que saber en cual estas o te enseñaria los datos de
     otra. Se pone aqui, en el unico sitio por donde pasa todo, y no en cada pantalla: una
     pantalla nueva lo lleva sin que nadie se acuerde.
     El servidor NO se fia de esto: comprueba que esa empresa sea de verdad una de las tuyas. */
  if (ESTOY_EN && ESTOY_EN.clave) cuerpo.empresa = ESTOY_EN.clave;
  for (var k in extra) if (extra.hasOwnProperty(k)) cuerpo[k] = extra[k];

  /* CUANDO FALLA, TAMBIEN SE CONTESTA (27-12-2026). Hasta hoy esto pintaba el cartel rojo de
   * arriba y se acababa ahi: `cuando` NO se llamaba nunca. Y `cuando` es quien apaga el
   * "Un momento...", quien vuelve a encender el boton y quien saca al orbe de "pensando". Sin
   * cobertura, cada una de las dieciseis pantallas se quedaba cargando para siempre y la unica
   * salida era recargar. Se veia poco porque la red casi siempre va; en una obra, no.
   * Ahora se contesta SIEMPRE, y se contesta como contesta el servidor cuando dice que no
   * -`{ok:false, porque, dilo}`-, que es la forma que todas las pantallas ya saben leer. No hace
   * falta tocarlas una a una: lo que ya hacen con un "no" del servidor vale igual para esto.
   * EL CARTEL DE ARRIBA SE QUEDA. Son dos cosas distintas: el cartel dice que la aplicacion no
   * habla con el servidor, y lo de la pantalla dice que ESTA accion no salio. Quitar el cartel
   * dejaria sin aviso a las llamadas que no pintan nada (apuntar, borrar, marcar hecho).
   * Y SE CONTESTA UNA SOLA VEZ, pase lo que pase: `contesta` se cierra con `yaEsta`. */
  var yaEsta = false;
  function contesta(r) {
    if (yaEsta) return;
    yaEsta = true;
    if (typeof cuando === 'function') cuando(r);
  }
  function falla(dilo, porque) {
    problema(dilo);
    contesta({ ok: false, porque: porque || 'sin_respuesta', dilo: dilo });
  }

  /* SIN CONFIGURACION TAMBIEN SE CONTESTA, y esta salida se me habia pasado (27-12-2026). Estaba
     arriba del todo con un `return` a secas: era el mismo fallo que el de la red, en la primera
     linea de la funcion. Se vio al probarlo en la cara de mentira, que no lleva `config.js`: la
     pantalla se quedaba en "Un momento..." para siempre, y aqui ni siquiera habia red que
     culpar. En la aplicacion de verdad `config.js` esta, pero en un movil con mala cobertura
     puede no llegar a cargar, y entonces pasa exactamente esto. */
  if (!window.CONFIG || !CONFIG.PORTAL) {
    falla('Falta configurar la direccion del portal en config.js.', 'sin_config');
    return;
  }

  /* EL PLAZO, porque un fetch puede no acabar nunca. `catch` salta cuando la red falla, pero si
     la peticion sale y nadie contesta -el movil pierde cobertura con la peticion en el aire,
     Apps Script se queda colgado- la promesa no se resuelve ni se rompe, y sin esto volveriamos
     al mismo "Un momento..." eterno por otro camino.

     LO QUE ESTE PLAZO **NO** SABE, y hay que decirlo porque cambia lo que se le escribe a Eric:
     si la peticion ESCRIBE -apuntar unas vacaciones, aprobar, marcar una tarea hecha- y se pasa
     del plazo, aqui no hay forma de saber si el servidor la guardo o no. Lo unico que sabemos es
     que no ha contestado. Por eso el aviso NO dice "no se ha hecho": dice que no contesta y que
     se mire antes de repetir. Decir que no se hizo seria mentir la mitad de las veces, y la
     mitad cara: Eric le daria otra vez y las vacaciones quedarian apuntadas dos veces.
     Cuarenta segundos y no veinticinco, por lo mismo: Apps Script arranca en frio despacio, y
     una escritura sobre una hoja grande se le puede ir. Cuanto mas largo el plazo, menos veces
     se llega a esta duda. El precio es esperar mas cuando de verdad no hay nadie al otro lado,
     y es un precio justo: esperar de mas molesta, duplicar una peticion se arregla a mano. */
  var plazo = setTimeout(function () {
    falla('El servidor no contesta. Mira si se ha guardado antes de volver a darle.',
          'sin_respuesta');
  }, 40000);

  fetch(CONFIG.PORTAL, {
    method: 'POST',
    /* Texto llano a proposito: con cualquier otro tipo el navegador pide permiso antes
       (preflight) y Apps Script no sabe contestar a eso. */
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(cuerpo)
  })
    .then(function (r) { return r.json(); })
    .then(function (r) { clearTimeout(plazo); contesta(r); })
    .catch(function (e) {
      clearTimeout(plazo);
      /* El motivo de verdad casi siempre es que no hay cobertura, y eso se dice en castellano
         antes de soltar el mensaje tecnico. */
      falla(navigator.onLine === false
        ? 'No hay internet. Vuelve a probar cuando tengas cobertura.'
        : 'No he podido hablar con el servidor: ' + (e.message || e), 'sin_red');
    });
}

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
      /* "con tu cuenta de Google", NO "con tu correo de trabajo" (15-12-2026). La frase de antes
         era verdad mientras los permisos estaban en "Interno", donde solo pasaban las cuentas del
         dominio de la empresa; en cuanto Eric los pase a "Externo" deja de serlo, y el que entre
         con su Gmail pensara que se ha equivocado de sitio. Esta vale en los dos casos. */
      '<p class="bajo" id="bajo">Entra con tu cuenta de Google.</p>' +

      '<div class="tarjeta" id="entrar">' +
        '<div id="botonGoogle"></div>' +
        '<p class="bajo" style="margin:14px 0 0">' +
          'Se entra con el correo para que cada uno vea solo lo suyo. Nadie ve las cosas de otro.' +
        '</p>' +
      '</div>' +

      /* LA PORTADA DE DENTRO (13-12-2026). Eric, al verla en el movil: *"quiero que cuando entre
         yo con mi usuario ya salga Jarvis directamente para hablar con el"*. Asi que al entrar NO
         sale una lista: sale Jarvis, con su orbe y su cajon, y el resto de la casa queda debajo
         en fichas de colores. La lista de dieciseis botones iguales era lo que el llamo cutre, y
         tenia razon.
         El titulo y el sello de la portada se esconden al entrar y su sitio lo ocupa `cabecera`,
         que dice lo mismo en una linea: quien eres y en que casa estas. */
      '<div id="dentro" hidden>' +
        '<div class="cabecera">' +
          '<div class="sello" id="selloDentro"></div>' +
          '<div class="cabeceraQuien">' +
            '<p class="cabeceraHola" id="hola"></p>' +
            '<p class="cabeceraCasa" id="casa"></p>' +
          '</div>' +
          /* VOLVER AL INICIO (23-12-2026). Al quitar la ficha de La torre, desde una empresa NO
             QUEDABA NINGUNA FORMA de volver a EYGHT World: el boton "Volver" de las pantallas
             lleva al menu de la casa en la que estas, no al inicio, y la cabecera no se podia
             pulsar. Sin esto, entrar en Lanette dejaba encerrado hasta recargar la pagina.
             SOLO SALE EN UNA EMPRESA: en EYGHT ya estas en el inicio.
             Y SE VE, que es la leccion del 18-12-2026 con el boton de volver: cara de boton, no
             texto gris. Si el que lo usa no lo ve, no existe. */
          '<button class="aCasa" id="aCasa" type="button" hidden>Volver al inicio</button>' +
        '</div>' +
        /* EL ORBE Y LA CIUDAD, UNO AL LADO DEL OTRO (20-12-2026, por la tarde). Eric: *"el orbe
           no lo has puesto a un lado, lo has hecho pequeño, yo quiero que se vea todo en la
           primera imagen de la página"*. Por la mañana encogi el orbe, que era lo unico que se
           podia hacer con los dos bloques apilados; esto es lo que pedia de verdad.
           POR QUE HACE FALTA ESTE DIV: para que dos cosas se pongan en fila tienen que ser
           hermanas dentro del mismo padre. El orbe y la ciudad no lo eran -la ciudad vivia
           dentro de la torre, junto a los rotulos y las fichas-, y mientras siguiera ahi no
           habia CSS que las pusiera al lado sin arrastrar tambien a las ocho fichas. */
        '<div id="inicioArriba">' +
          '<div id="inicioJarvis"></div>' +
          '<div id="inicioCiudad"></div>' +
        '</div>' +
        /* LA TORRE, DENTRO DE EYGHT (20-12-2026). Eric: *"si entro en eyght world, ahi dentro
           tienen que estar las 8 empresas y el circulo"*. Solo se llena en la holding; en una
           empresa se queda vacio, porque las ocho no son asunto suyo. Desde la tarde del 20-12
           aqui quedan los rotulos y las fichas: el circulo se fue arriba, al lado del orbe. */
        '<div id="inicioTorre"></div>' +
        /* LOS NUMEROS DE LA EMPRESA (27-12-2026). Eric, probando la app: *"quiero que cuando
           entro en cada empresa, ver todas las metricas, estadisticas, notificaciones
           pendientes, etc"*. Va AQUI, entre el orbe y las fichas, porque es lo que pidio: verlo
           al entrar, sin abrir nada. Debajo de las fichas habria que buscarlo, y entonces da
           igual que este. Nace escondido: hasta que el servidor contesta no hay nada que enseñar,
           y un hueco vacio empuja las fichas hacia abajo para nada. */
        '<div id="resumen" hidden></div>' +
        '<p class="rotuloResto" id="rotuloResto" hidden>Y lo demás de la casa</p>' +
        /* SIN class="rejilla" AQUI, y es importante: las rejillas van DENTRO. Si este div fuera
           el grid, cada hijo ocuparia una celda y el rotulo "Todavia no esta hecho" se pondria
           al lado de las fichas en vez de debajo, dejandolas en media pantalla. Pasó al
           montarlo el 13-12-2026 y se vio en la primera captura. */
        '<div id="puertas"></div>' +
        '<p class="pie"><span id="quien"></span> · ' +
          '<button class="salir" id="salir" type="button">Salir</button></p>' +
      '</div>' +

      /* Una pantalla de dentro. Vive aqui al lado del menu y se enseña una o la otra: asi abrir
         una pantalla no recarga la pagina ni vuelve a pedir el login. */
      '<div id="pantalla" hidden>' +
        /* SE LLAMA `volverPantalla` Y NO `volver`, Y ESO ARREGLA UN FALLO GORDO (25-12-2026).
           Con el nombre corto, este boton DESAPARECIA de todas las pantallas de dentro y no habia
           forma de volver al menu mas que con el boton atras del movil. El culpable:
           `urbanizacion.js`, el dibujo de la ciudad, que viene de su pagina suelta
           `jarvis_presencia.html` y alli tiene SU PROPIO boton con el id `volver` ("Volver
           fuera"). Al cargarse dentro de la aplicacion para pintar el circulo, su `marcoVista()`
           hace `$('volver').hidden = !dentro`, y como en la aplicacion nunca esta "dentro" de una
           casa, lo escondia. Pillaba este porque es el unico `volver` del documento.
           Y no dio ni un error en la consola: urbanizacion.js resuelve los ids con
           `document.getElementById(id) || NADIE`, un objeto que se traga todo. Ese guardarrail
           evita que la ciudad reviente en paginas donde su marco no existe -y esta bien-, pero
           justo aqui tapo el problema en vez de enseñarlo: los demas ids suyos (`tituloCasa`,
           `donde`, `pista`, `ficha`, `casaPie`) no existen en la aplicacion y caen en NADIE sin
           hacer daño; `volver` SI existia.
           Se arregla aqui y no en urbanizacion.js a proposito: ese archivo sale de la pagina de
           la ciudad y el dia que se vuelva a generar se llevaria por delante el parche. Con el
           nombre cambiado, su `$('volver')` cae en NADIE como todos los demas.
           Es el mismo boton del 18-12-2026, cuando Eric dijo *"no hay boton para volver atras,
           pasa lo mismo en todas, obras, facturas, etc"*. Aquella vez estaba y no se veia por el
           color; esta vez estaba y no se veia porque alguien lo escondia. */
        '<button class="volver" id="volverPantalla" type="button">Volver</button>' +
        '<h2 id="pantallaQue"></h2>' +
        '<p class="bajo" id="pantallaDe"></p>' +
        '<div id="pantallaCuerpo"></div>' +
        '<p class="pie"><span id="quien2"></span> · ' +
          '<button class="salir" id="salir2" type="button">Salir</button></p>' +
      '</div>' +

      '<div class="tarjeta" id="problema" hidden><p class="aviso" id="problemaTexto"></p></div>' +

      /* EL ORBE, EN TODAS LAS PANTALLAS (Eric, 20-12-2026: *"el orbe tiene que salir siempre en
         todas las pantallas"*). Es EL MISMO orbe de la portada, no otro: vive en un canvas y solo
         puede estar en uno, asi que se MUDA aqui al abrir una pantalla y vuelve arriba al salir.
         Dos orbes serian dos bucles de dibujo girando a la vez y el movil se calienta.
         VA FUERA de #dentro y de #pantalla a proposito: las dos se esconden la una a la otra, y lo
         que tiene que estar SIEMPRE no puede colgar de algo que se esconde.
         No sale en el menu ni en la charla, y no es un olvido: en esos dos sitios el orbe ya esta,
         grande y entero. Uno pequeño en la esquina seria el mismo orbe dos veces. */
      '<div id="orbeFlotante" hidden>' +
        '<canvas id="orbeChico" class="elOrbeChico" width="240" height="240" ' +
                'aria-label="Hablar con EYWA"></canvas>' +
        /* EL ROTULO DEL RINCON (26-12-2026). Desde que el orbe pequeño escucha, hace falta: un
           dibujo bonito que no dice si te esta oyendo no sirve de nada -lo mismo que ya estaba
           escrito para el orbe grande-. Nace vacio y solo dice algo mientras anda en algo. */
        '<p class="rotuloRincon" id="rotuloRincon" role="status"></p>' +
      '</div>' +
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

/* ------------------------------------------------- LA CARA DE LA EMPRESA, EN UN SITIO Y NO EN DOS
 *
 * POR QUE SE JUNTA ESTO (16-12-2026). Lo de abajo estaba escrito DOS VECES, palabra por palabra,
 * en `pinta()` y en `entraEnLaEmpresa()`. Mientras las dos copias dijeran lo mismo no se notaba;
 * el dia que se toque una y no la otra, la cabecera enseñara una cosa al entrar y otra al cambiar
 * de empresa, y eso no se ve en una prueba rapida sino usando la aplicacion un rato. Se junta
 * ahora, antes de tocar el logo, para que el arreglo valga en los dos sitios a la vez.
 *
 * SE ARRASTRA EL SELLO CUADRADO Y NO LA MARCA HORIZONTAL, y conviene saber por que, porque la
 * tentacion de añadirla es inmediata (16-12-2026: la añadi, el supervisor la caz0 y se quito).
 * DOS RAZONES, las dos comprobadas en el codigo:
 *   1. NO SE VERIA. Dentro, `pinta()` y `entraEnLaEmpresa()` esconden `marca` en cuanto terminan
 *      (`$('marca').hidden = true`). Da igual lo que se arrastre: la cabecera de dentro solo
 *      tiene un hueco cuadrado de 42 px, `selloDentro`.
 *   2. PODRIA ROMPER ALGO. Si la marca llega a `caraDe()` tambien dentro y esa imagen falla o
 *      tarda, su `onerror` vuelve a encender el sello grande y el titulo de la PORTADA, y eso
 *      ocurre DESPUES de que se hayan escondido: la cabecera gigante reapareceria dentro de la
 *      aplicacion. Antes no podia pasar porque la marca no llegaba ahi.
 * O sea que para enseñar el logo entero dentro no basta con arrastrarlo: hay que rehacer la
 * cabecera y apagar ese `onerror` mientras se esta dentro. Esta preguntado a Eric. */
function conLaCaraDeLaPortada(e) {
  /* Solo si es LA MISMA empresa por la que se ha entrado. A otra no se le pone la cara ajena:
     antes una letra que una mentira. */
  if (!PORTADA.clave || String(e.clave || '').toLowerCase() !== String(PORTADA.clave).toLowerCase()) {
    return e;
  }
  if (!e.logo && PORTADA.logo) return Object.assign({}, e, { logo: PORTADA.logo });
  return e;
}

/* El sello de la cabecera de dentro: el cuadradito que va al lado de "Hola, Fulano".
   Si no hay imagen, la inicial; si la imagen no carga, vuelve la inicial. Un hueco vacio ahi
   parece que la aplicacion se ha roto. */
function ponSelloDentro(cara) {
  var selloDentro = $('selloDentro');
  selloDentro.textContent = '';
  /* EL CUADRO DE DETRAS, SOLO CUANDO HACE FALTA (16-12-2026). Eric, viendo la app por dentro:
     *"no me gusta que los logos se vean con el fondo negro, parece una pegatina enganchada"*.
     Tenia razon, y el motivo es este: el cuadro es `background:var(--marca)`, y la marca de EYGHT
     es `#1F2A24`, que sobre el fondo oscuro de la aplicacion es casi el mismo negro. En LA PORTADA
     ese cuadro si hace falta -alli el sello va sobre el color de la empresa y lo despega del
     fondo-, pero aqui dentro no despega de nada: solo dibuja un recuadro alrededor del logo.
     CUANDO NO HAY LOGO EL CUADRO SE QUEDA, y no es un olvido: lo que se pinta entonces es una
     letra suelta, y una letra sin nada detras no se lee como un sello, se lee como una letra
     perdida en la esquina. Por eso la clase se pone solo si de verdad hay imagen, y por eso se
     quita en el `onerror`: si el archivo no carga, vuelve la letra Y vuelve su cuadro. */
  if (!cara.logo) { selloDentro.className = 'sello'; selloDentro.textContent = inicial(cara); return; }
  var mini = document.createElement('img');
  mini.alt = '';
  mini.onerror = function () { selloDentro.className = 'sello'; selloDentro.textContent = inicial(cara); };
  mini.src = cara.logo;
  selloDentro.className = 'sello conLogo';
  selloDentro.appendChild(mini);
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
  /* Si el servidor no manda la cara y es LA MISMA empresa por la que se ha entrado, se queda la
     de la portada: sin esto el sello bajaba de monograma a letra justo al entrar, que parece que
     algo se ha roto. Lo de dentro, en `conLaCaraDeLaPortada`. */
  var e = conLaCaraDeLaPortada(yo.empresa || {});
  caraDe(e);
  $('bajo').textContent = yo.nombre ? ('Hola, ' + yo.nombre + '.') : '';

  /* LA CABECERA DE DENTRO. El sello y el titulo grandes son de la PORTADA, de antes de entrar;
     una vez dentro ocupan media pantalla para decir algo que ya sabes. Se esconden y en su sitio
     va una linea: tu nombre y la casa en la que estas. */
  $('hola').textContent = yo.nombre ? ('Hola, ' + yo.nombre) : 'Hola';
  $('casa').textContent = e.nombre || PORTADA.nombre || '';
  ponSelloDentro(e);
  $('marca').hidden = true; $('sello').hidden = true; $('titulo').hidden = true;
  $('bajo').hidden = true;

  /* LO QUE FUNCIONA ARRIBA, LO QUE FALTA ABAJO Y APARTE (11-12-2026).
     Antes salian las dieciseis puertas en una sola lista, y doce de ellas apagadas. Quien entra a
     trabajar tiene que ver primero lo que PUEDE hacer; lo que falta importa, pero no el primer
     dia a las siete de la mañana. Las pendientes se siguen enseñando, porque esconderlas seria
     prometer menos de lo que va a haber, pero debajo y con su titulo. */
  pintaLasFichas(yo);
  torreEnLaPortada(yo);

  $('quien').textContent = yo.correo || '';
  $('quien2').textContent = yo.correo || '';
  $('entrar').hidden = true;
  $('dentro').hidden = false;

  /* Y LO ULTIMO ES LO PRIMERO QUE SE VE: Jarvis montado y esperando, sin tener que pulsar nada.
     Si el usuario entro por un enlace a una pantalla concreta (#agenda), manda el enlace: para
     eso lo escribio. */
  colocaElOrbe();
}

/* DONDE VA EL ORBE: AL RINCON SI HAY CIUDAD, GRANDE SI NO (23-12-2026).
 *
 * Eric: *"pero sigo sin ver el orbe y la ciudad en el mismo plano, sin tener que bajar hacia
 * abajo, pon el orbe en una esquina en pequeño y la ciudad debajo"*. Hasta hoy, en el movil, el
 * orbe grande con su cajon de escribir ocupaba la primera pantalla entera y la ciudad empezaba
 * por debajo del pliegue; al lado solo cabian en una ventana ancha. Encogerlo ya se probo el
 * 20-12 y no era eso.
 * Ahora, en EYGHT World el orbe se muda al rincon -el MISMO sitio y el mismo tamaño que ya usa en
 * las pantallas de dentro, no un invento nuevo- y la ciudad se queda arriba, sola y entera.
 * Tocarlo lleva a la charla, igual que en las demas pantallas.
 * EN UNA EMPRESA NO CAMBIA NADA: alli no hay ciudad, el orbe es lo unico que hay arriba y sigue
 * grande con su cajon, que es como Eric lo pidio el 13-12.
 *
 * ESTA EN UNA FUNCION APARTE PORQUE HAY DOS CAMINOS, y me costo una pasada verlo: `pinta()` dibuja
 * la portada al ENTRAR en la aplicacion y `menu()` al volver a ella. Puse la decision solo en
 * `menu()`, y al arrancar la pagina salia la ciudad arriba y NINGUN orbe: ni el grande -escondido
 * por `apretaElOrbe`- ni el del rincon, que nadie encendia. Una decision, un sitio.
 *
 * `TORRE_EN_LA_PORTADA` es lo que dice si hay ciudad: `torreEnLaPortada` la deja en null cuando no
 * la hay -ni holding, ni permiso- y con la clave de la casa cuando si, asi que hay que llamar a
 * esto DESPUES de ella. */
function colocaElOrbe() {
  /* SIEMPRE AL RINCON, TAMBIEN EN UNA EMPRESA (26-12-2026). Hasta hoy esto era `orbeChico(hayCiudad)`:
     en EYGHT World, con ciudad, el orbe se iba al rincon; en KTORCE, sin ciudad, se quedaba grande
     arriba con su cajon de escribir. Eric entro en KTORCE por su ficha y dijo: *"me sale el orbe en
     grande con lo de escribir etc, no quiero eso, el orbe en pequeño te va hablando si tienes el
     micro activo y se va moviendo por dentro segun lo que le dices"*. Asi que el orbe grande se va
     de TODAS las portadas y queda uno solo, el del rincon, igual en las 16 pantallas y en las dos
     portadas. Tocarlo abre la charla, que es donde esta el cajon de escribir para quien lo quiera.
     El cajon de la portada ya no se llena: `llenaJarvis` aqui sobraba en cuanto el div se esconde,
     y llenarlo igualmente seria pedirle al servidor una pantalla que nadie va a ver. */
  orbeChico(true);
}

/* LA HOLDING NO ES UNA EMPRESA MAS, Y EL MENU TIENE QUE NOTARLO (20-12-2026).
   Eric: *"no tiene sentido que entremos en eyght world, y salgan las obras, facturas etc, que eso
   es de las empresas, no de la holding, eyght tiene que salir lo de la torre, el panel de las 8
   empresas, el circulo y el orbe"*. Y tiene razon: EYGHT World no monta cocinas ni factura, son
   sus ocho plantas las que lo hacen. Un menu que ofrece "Obras" en la holding promete una pantalla
   que, como mucho, saldria vacia.

   LO QUE AQUI NO SE TOCA, Y ES IMPORTANTE: los PERMISOS. `yo.puertas` lo manda el servidor y sigue
   diciendo lo mismo; esto solo decide QUE SE ENSEÑA en cada casa. Si algun dia hiciera falta que
   el servidor tambien lo cortase, se hace alli: recortarlo aqui seria seguridad de mentira, que es
   peor que ninguna, porque el menu lo puede cambiar cualquiera desde el navegador.

   LA LISTA ES DE LO QUE SE QUEDA, NO DE LO QUE SE VA, y a proposito: una pantalla nueva no se cuela
   sola en la holding por olvido.

   AGENTES Y ACCESOS SE QUEDAN AQUI, Y LO DECIDIO ERIC el 20-12-2026: *"Dejalas en eyght"*. Los
   puse yo primero con su criterio, se lo pregunte, y contesto que si. NO SE LE VUELVE A PREGUNTAR;
   esta cerrado en DECISIONES.md. Los dos porques, que es lo que hace falta recordar:

   - LOS AGENTES NO SON PERSONAS: son los robots de Jarvis, los automatismos que corren solos de
     noche. Hoy son del sistema entero y `agentes_ver` los devuelve todos juntos, asi que son de la
     holding. El dia que cada empresa tenga los suyos esto se parte en dos -en cada empresa los
     suyos, en EYGHT el cuadro de las ocho-, y ese dia el cambio es del servidor, no de aqui.
   - ACCESOS VIVE ARRIBA POR SEGURIDAD, no por comodidad: reparte entrada A LAS OCHO. Si viviera
     dentro de una empresa, quien administrase esa empresa tendria la llave de las otras siete.
     No confundirlo con Personal, que si es de cada empresa: personal es la gente, accesos es la
     llave de la app. */
var PUERTAS_DE_LA_HOLDING = ['torre', 'agentes', 'accesos'];

/* LO QUE NO ES DE TODAS LAS EMPRESAS (23-12-2026).
 *
 * Hasta hoy, Eric entraba en Futurey o en Lanette y veia EXACTAMENTE el mismo menu que en KTORCE:
 * las puertas las da el servidor por el ROL (jefe, encargado, empleado), no por la empresa, asi
 * que lo unico que cambiaba al cambiar de planta eran el color, el sello y los datos de dentro.
 * Lo eligio el: *"esconder lo que no usan"*, y lo de Futurey lo dijo con sus palabras, *"mas que
 * obras, proyectos, y pedidos no"*.
 *
 * ESTO ES LA PANTALLA, NO EL PERMISO, y conviene no confundirlo nunca. Quien manda sigue siendo
 * `ID_PUERTAS` en el servidor (identidad.js): si una puerta no esta en la lista de tu rol, no
 * existe para ti y el servidor no te sirve sus datos. Lo de aqui solo decide QUE SE ENSEÑA en la
 * casa en la que estas. No es un agujero: son sus propias empresas y es el jefe. Si algun dia hace
 * falta que de verdad no pueda pedirlos, eso se escribe arriba, en el servidor, y no aqui.
 *
 * SE MIRA LA PLANTA Y NO LA CLAVE, por lo mismo que `esLaHolding`: la clave la escribe Eric en la
 * pestaña Empresas y un dia puede llamarse de otra forma; la planta es el sitio y no se mueve.
 *
 * LAS PLANTAS QUE NO ESTAN AQUI LO ENSEÑAN TODO, a proposito. Las plantas 4 a 8 son sitios
 * guardados con nombre provisional y sin empresa todavia (Patrimonial, Inversion, Tapiceria,
 * Carpinteria, 8infinit8): esconderles cosas seria decidir por Eric lo que hace una empresa que
 * aun no existe. Cuando exista, se añade su fila.
 *
 * `quita`: puertas que no se pintan en esa planta. `llama`: la misma puerta con otro rotulo.
 * OJO CON LOS NOMBRES: `quita` usa el nombre de la PUERTA (lo que manda el servidor) y `llama`
 * vale para los dos sitios -la ficha del menu y la cabecera de la pantalla-, que para `obras` se
 * llaman igual. Si algun dia hay que renombrar una puerta cuya vista tiene otro nombre
 * (`vacaciones_todas` abre la vista `vacaciones`), hay que poner las DOS entradas. */
var MENU_POR_PLANTA = {
  /* FUTUREY LIDER HOMES (planta 2) · compra y venta de inmuebles.
     No se construye ninguna pantalla nueva: la de Obras ya sirve, cambia lo que cuenta una fila
     -un inmueble en marcha en vez de una obra de mobiliario-, y por eso esto es un rotulo y no un
     archivo. Pedidos fuera: no compra tableros a Jualmi. (Presupuestos, que es lo otro que pidio,
     NO existe todavia como pantalla: eso es trabajo aparte y esta dicho en el registro.) */
  2: {
    quita: ['pedidos'],
    deja: ['agentes'],
    llama: { obras: { que: 'Proyectos', de: 'Los inmuebles en marcha y lo que falta' } }
  },
  /* LANETTE HORTA (planta 3) · heladeria.
     Obras fuera. Pedidos SE QUEDA, y no es un descuido: una heladeria pide a proveedores -leche,
     fruta, envases, cucuruchos-, solo que no de melamina. */
  3: { quita: ['obras'], deja: ['agentes'] }
};

/* `deja`: LO DE LA HOLDING QUE SI SALE AQUI (23-12-2026).
 *
 * Eric quiere OCHO cuadros por empresa, pares, para que el menu cierre: *"cierra el circulo de 8
 * cosas, siempre cosas pares"*. Quitando Accesos y Los agentes -que son de EYGHT- KTORCE queda en
 * ocho clavados, y las plantas 4 a 8 tambien. Futurey y Lanette se quedaban en SIETE, porque a una
 * le falta Pedidos y a la otra Obras.
 * El dijo como cerrarlo: *"no quites los agentes en Lanette, o añade otro que veas"*. De las ideas
 * que dio, "suministros" es lo que ya hace Pedidos y "contabilidad" lo que ya hace Facturas:
 * serian dos nombres para la misma pantalla. Y una ficha nueva sin nada detras es un cuadro que al
 * tocarlo no hace nada, que es peor que siete.
 * Asi que Los agentes, que existe y funciona, en esas dos. EN KTORCE NO, y no es un capricho: alli
 * el menu ya lo llenan las ocho cosas de su trabajo. Esta tabla es justo para esto -lo que enseña
 * cada casa, decidido una por una-, asi que la razon no tiene que valer para todas.
 *
 * ACCESOS NO ENTRA AQUI NUNCA. Eso no es contar cuadros: reparte la entrada a las ocho empresas, y
 * dentro de una significa que quien administre esa tiene la llave de las otras siete. */

/* El rotulo de una puerta o de una pantalla en la casa en la que estas. Devuelve el mismo objeto
   cuando no hay nada que cambiar -que es lo normal-, y una copia cuando lo hay: tocar el original
   dejaria el rotulo nuevo pegado para siempre, tambien al volver a KTORCE. */
function comoSeLlamaAqui(nombre, base) {
  var fila = MENU_POR_PLANTA[Number((ESTOY_EN || (YO && YO.empresa) || {}).planta)];
  var otro = fila && fila.llama && fila.llama[nombre];
  if (!otro) return base;
  var copia = {};
  for (var k in base) if (base.hasOwnProperty(k)) copia[k] = base[k];
  if (otro.que) copia.que = otro.que;
  if (otro.de) copia.de = otro.de;
  return copia;
}

/* LA TORRE DENTRO DE LA PORTADA DE EYGHT (20-12-2026).
   Eric: *"pero no lo entiendes, que si entro en eyght world, ahi dentro tienen que estar las 8
   empresas y el circulo, es dentro de eyght donde tienen que verse"*. Tenia razon y yo lo habia
   dejado a medias: habia quitado de EYGHT lo que no era suyo, pero lo que SI es suyo seguia detras
   de una ficha. EYGHT World ES la torre; una ficha "La torre" dentro de EYGHT es una puerta al
   sitio donde ya estas, igual que lo seria una ficha de Jarvis en la portada.

   SOLO EN LA HOLDING. En una empresa esto se vacia: las ocho plantas no son asunto suyo. Hasta el
   23-12-2026 aqui ponia que alli la ficha "La torre" si tenia sentido, "porque es como se vuelve
   a elegir casa". YA NO: Eric la quito de todas partes (*"esa eliminala"*) y volver a elegir casa
   lo hace el boton "Volver al inicio" de la cabecera. No se vuelve a poner la ficha.

   POR QUE SE RECUERDA CON QUE CASA SE PINTO: la torre dibuja la ciudad en un lienzo, y `menu()`
   corre cada vez que se vuelve de una pantalla. Repintarla en cada vuelta seria volver a dibujar
   la ciudad entera para enseñar exactamente lo mismo. */
var TORRE_EN_LA_PORTADA = null;        // clave de la casa con la que esta pintada; null = no esta

function torreEnLaPortada(yo) {
  var sitio = $('inicioTorre');
  var sitioCiudad = $('inicioCiudad');
  if (!sitio) return;
  var casa = ESTOY_EN || (yo && yo.empresa) || {};
  /* Y SE MIRAN LAS PUERTAS: si el servidor no te da 'torre', aqui no se pinta. Sin esto, cualquiera
     que entrase con la holding por delante veria las ocho empresas sin tener permiso para ellas. */
  if (!esLaHolding(casa) || ((yo && yo.puertas) || []).indexOf('torre') < 0) {
    sitio.textContent = '';
    if (sitioCiudad) sitioCiudad.textContent = '';
    TORRE_EN_LA_PORTADA = null;
    apretaElOrbe(false);                 // sin ciudad al lado, el orbe se queda solo arriba
    return;
  }
  /* Se marca SIEMPRE que haya torre, tambien cuando no hay que repintarla: si solo se hiciera al
     pintar, bastaria volver al menu una vez para que el orbe se quedase solo y a lo ancho. */
  apretaElOrbe(true);
  if (TORRE_EN_LA_PORTADA === (casa.clave || '')) return;    // ya esta, y es la misma casa
  llenaTorre(sitio, sitioCiudad);
  TORRE_EN_LA_PORTADA = casa.clave || '';
}

/* EL ORBE COMPARTE LA PRIMERA PANTALLA CON LA CIUDAD (20-12-2026). Eric, por la tarde: *"el orbe
   no lo has puesto a un lado, lo has hecho pequeño, yo quiero que se vea todo en la primera imagen
   de la página"*. En la portada de una empresa el orbe es lo unico que hay arriba y manda el solo;
   en EYGHT se pone a la izquierda y el circulo a la derecha, y los dos entran de una vez.

   DONDE NO CABEN DOS COLUMNAS (un movil de pie) siguen uno encima del otro, y ahi el orbe si se
   encoge: en 375 px no hay sitio para ponerlos al lado sin que el circulo quede del tamaño de un
   sello. Lo uno o lo otro lo decide el ancho, no esta funcion.

   SE HACE CON UNA CLASE Y NO TOCANDO ESTILOS A MANO: el tamaño es cosa del CSS, y repartirlo entre
   el CSS y el codigo es como se acaba con dos sitios que dicen cosas distintas. Aqui solo se dice
   "esta pantalla lleva ciudad"; que pase con eso, lo decide `puerta.css`.
   `className` entero y no `classList`: es la forma en que se escribe en todo este archivo. */
function apretaElOrbe(si) {
  var donde = $('inicioJarvis');
  /* Y el padre, que es quien reparte el sitio: el hijo no puede decidir cuanto hay.
     Las dos marcas dicen lo mismo y se ponen juntas, para que no pueda quedar una sin la otra. */
  var arriba = $('inicioArriba');
  if (arriba) arriba.className = si ? 'conCiudad' : '';
  if (!donde) return;
  donde.className = si ? 'conTorre' : '';
  /* EL HUECO DEL ORBE GRANDE NO OCUPA NUNCA (23-12-2026, y desde el 26-12 tambien sin ciudad).
     El orbe se ha ido al rincon -lo hace `colocaElOrbe()`-, y si este div se quedara puesto
     dejaria arriba un canvas muerto y el cajon de escribir empujando hacia abajo lo que de verdad
     importa: la ciudad en EYGHT World, las fichas de las pantallas en una empresa. Era `!!si`
     -solo con ciudad- hasta que Eric vio la portada de KTORCE en el movil y pidio el orbe pequeño
     tambien alli. El parametro sigue sirviendo para el reparto en dos columnas, que si es cosa
     de la ciudad; esconder el cajon ya no depende de el. */
  donde.hidden = true;
}

/* La planta 0 es EYGHT World, la holding; de la 1 a la 8, las empresas. Se mira la planta y no la
   clave porque la clave la escribe Eric en una hoja y un dia puede llamarse de otra forma. */
function esLaHolding(e) {
  return Number((e || {}).planta) === 0;
}

/* La casa de todas, de entre las tuyas, o null si no la tienes. La usa el boton "Volver al
   inicio": un empleado de Lanette no tiene EYGHT en su lista y entonces el boton no sale, que es
   lo correcto -no tiene inicio al que volver, su casa es la suya-. */
function laHolding() {
  var todas = (YO && YO.empresas) || [];
  for (var i = 0; i < todas.length; i++) if (esLaHolding(todas[i])) return todas[i];
  return null;
}

/* Las fichas de la casa en la que estas. Esto estaba DENTRO de `pinta()` hasta el 20-12-2026, y
   por eso al entrar en una empresa desde la torre el menu seguia enseñando las mismas: `pinta()`
   solo corre al entrar en la aplicacion, no al cambiar de casa. Ahora `menu()` tambien lo llama,
   que es lo que hace que cambiar de planta cambie de verdad lo que ves. */
function pintaLasFichas(yo) {
  var hechas = '', faltan = 0, hFaltan = '';
  var puertas = yo.puertas || [];
  var holding = esLaHolding(ESTOY_EN || yo.empresa || {});
  var deEstaPlanta = MENU_POR_PLANTA[Number((ESTOY_EN || yo.empresa || {}).planta)] || {};

  /* EL BOTON DE VOLVER AL INICIO, QUE AHORA ES LA UNICA SALIDA (23-12-2026). Va aqui y no en
     `entraEnLaEmpresa` porque esto corre SIEMPRE que se pinta el menu -tambien al entrar en la
     aplicacion y al volver de una pantalla-, y asi no hay un camino por el que la cabecera quede
     con el boton puesto estando ya en EYGHT. En la holding se esconde: ya estas en el inicio. */
  var aCasa = $('aCasa');
  if (aCasa) aCasa.hidden = holding || !laHolding();
  for (var i = 0; i < puertas.length; i++) {
    var nombreP = puertas[i];
    var p = PUERTAS[nombreP];
    if (!p) continue;                      // una puerta que el servidor nombra y aqui no existe: no se inventa
    /* JARVIS NO VA EN LA REJILLA: ya esta arriba, abierto y esperando. Ponerlo tambien aqui seria
       una puerta al sitio donde ya estas. */
    if (nombreP === 'jarvis') continue;
    /* LA TORRE NO ES UNA FICHA EN NINGUN SITIO (23-12-2026). Eric: *"porque pones la torre? esa
       eliminala, la torre es que la que se ve en la pagina principal, con volver al inicio ya
       vale"*.
       En EYGHT nunca lo fue -la torre ES la portada, y una ficha seria una puerta al sitio donde
       ya estas-; en una empresa si salia, como forma de volver a elegir casa. Eso lo hace ahora el
       boton "Volver al inicio" de la cabecera, que dice lo que hace. Una ficha del tamaño de
       "Facturas" para volver atras pesaba mas de lo que vale.
       SE QUITA AQUI Y NO EN EL SERVIDOR: la puerta 'torre' sigue siendo lo que da permiso para ver
       las ocho empresas, y `torreEnLaPortada` la mira antes de pintar nada. Quitarsela a Eric
       dejaria EYGHT World vacio. */
    if (nombreP === 'torre') continue;
    /* En la holding, solo lo que es de la holding. */
    if (holding && PUERTAS_DE_LA_HOLDING.indexOf(nombreP) < 0) continue;
    /* Y LO DE LA HOLDING, SOLO EN LA HOLDING (23-12-2026). Esto faltaba, y era la mitad que no
       estaba escrita: `PUERTAS_DE_LA_HOLDING` quitaba lo de las empresas estando en EYGHT, pero
       no quitaba lo de EYGHT estando en una empresa, asi que "Accesos" y "Los agentes" salian
       dentro de KTORCE, de Futurey y de Lanette.
       NO ES SOLO CONTAR CUADROS. Lo dice el comentario de esa lista, tres pantallas mas arriba:
       Accesos reparte la entrada A LAS OCHO, y dentro de una empresa significa que quien
       administre esa empresa tiene la llave de las otras siete. Los agentes son del sistema
       entero. Eric ya lo habia dicho el 20-12-2026: *"Dejalas en eyght"*.
       Esto es lo que deja el menu de KTORCE en OCHO cuadros, que es lo que pidio. */
    if (!holding && PUERTAS_DE_LA_HOLDING.indexOf(nombreP) >= 0 &&
        (deEstaPlanta.deja || []).indexOf(nombreP) < 0) continue;
    /* Y LO QUE NO ES DE ESTA EMPRESA, FUERA (23-12-2026). Va DESPUES de lo de la holding porque
       `MENU_POR_PLANTA` habla de las plantas 1 a 8; en EYGHT no hay fila y no quita nada. */
    if (deEstaPlanta.quita && deEstaPlanta.quita.indexOf(nombreP) >= 0) continue;
    p = comoSeLlamaAqui(nombreP, p);
    if (p.existe) {
      /* La señal, de momento, solo la de las vacaciones que esperan respuesta: es la unica cosa de
         la app en la que alguien espera a que tu hagas algo. El dia que haya otra, se añade aqui
         al lado y no hay que tocar la ficha. */
      hechas += fichaDePuerta(p, false,
                              nombreP === 'vacaciones_todas' ? yo.vacaciones_esperando : 0);
    } else {
      faltan++;
      hFaltan += fichaDePuerta(p, true);
    }
  }
  /* Dos rejillas separadas por su rotulo, y el rotulo FUERA de la rejilla: metido dentro ocuparia
     una celda y partiria las fichas en columnas descuadradas. */
  var h = hechas ? '<div class="rejilla">' + hechas + '</div>' : '';
  if (faltan) {
    h += '<p class="rotuloResto">Todavía no está hecho · ' +
         (faltan === 1 ? '1 pantalla' : faltan + ' pantallas') + '</p>' +
         '<div class="rejilla">' + hFaltan + '</div>';
  }
  /* "Y LO DEMÁS DE LA CASA", SÓLO EN LA HOLDING (25-12-2026). Ese rotulo nacio para separar las
     ocho empresas de lo que va debajo -Accesos y Los agentes-, y en la portada de EYGHT dice la
     verdad. Dentro de una empresa no: arriba no hay mas que el orbe, asi que encabezaba LO UNICO
     que hay (Obras, Facturas, Pedidos...) y encima "la casa" suena a la holding. Se lo enseñe a
     Eric en el repaso del 25-12 y dijo ***"Quítalo"***.
     Se esconde, no se borra el nodo: el HTML de `monta()` lo deja puesto y `pintaLasFichas` corre
     cada vez que se cambia de casa, asi que tiene que poder volver a salir al entrar en EYGHT.
     El otro rotulo, el de "Todavía no está hecho", NO se toca: ese separa dos rejillas de verdad
     y hace falta en todas partes. */
  $('rotuloResto').hidden = !hechas || !holding;
  $('puertas').innerHTML = h || '<p class="bajo">Todavia no tienes nada aqui dentro.</p>';

  var fuera = $('puertas').querySelectorAll('button[data-donde]');
  for (var j = 0; j < fuera.length; j++) {
    fuera[j].onclick = function () { location.href = this.getAttribute('data-donde'); };
  }
  /* Las de dentro NO navegan a mano: cambian el # y el router hace el resto. Asi el boton atras
     del movil funciona sin programarlo. */
  var dentro = $('puertas').querySelectorAll('button[data-vista]');
  for (var k = 0; k < dentro.length; k++) {
    dentro[k].onclick = function () { location.hash = '#' + this.getAttribute('data-vista'); };
  }
}

/* ======================================================= LOS NUMEROS DE LA PORTADA (27-12-2026)
 *
 * LO QUE PIDIO ERIC, probando la app en el movil el 26-12-2026: *"quiero que cuando entro en cada
 * empresa, ver todas las metricas, estadisticas, notificaciones pendientes, etc"*. Era la tercera
 * de las tres cosas de aquel mensaje; las otras dos se hicieron ese mismo dia.
 *
 * LAS CUATRO DECISIONES DE ESTE TROZO
 *
 * 1. EN LA HOLDING NO SALE. Eric lo dejo dicho el 23-12-2026: *"no tiene sentido que entremos en
 *    eyght world, y salgan las obras, facturas etc, que eso es de las empresas, no de la
 *    holding"*. EYGHT World no monta ni factura. Si el resumen saliera alli seria exactamente lo
 *    que mando quitar, con otra forma. Se comprueba con `esLaHolding`, la misma funcion que ya
 *    decide que fichas salen.
 *
 * 2. SE PIDE UNA VEZ POR CASA, NO CADA VEZ QUE SE VUELVE AL MENU. `menu()` corre al entrar, al
 *    cambiar de empresa y CADA VEZ que se sale de una pantalla: sin esto, ir y volver de Facturas
 *    tres veces serian tres peticiones de siete hojas cada una. Se guarda lo contestado en
 *    `RESUMEN_DE` y se vuelve a pintar de memoria. Al cambiar de casa, se pide otra vez.
 *
 * 3. LA PORTADA NO ESPERA A ESTO. Las fichas se pintan antes y el resumen aparece cuando llega:
 *    es un dato de mas, no la pantalla. Por eso mismo el hueco nace escondido, y si no hay nada
 *    que enseñar se queda escondido en vez de dejar un cuadro vacio.
 *
 * 4. SI FALLA, SE DICE. El plazo y el "no" los pone `pide()` desde esta misma mañana, asi que
 *    aqui basta con leer `r.ok`. Un resumen que se queda en "mirando..." para siempre es la misma
 *    mentira que la ficha de las estancias del 26-12: hace creer que el dato viene.
 */
var RESUMEN_DE = null;      // la clave de la casa cuyos numeros ya tenemos
var RESUMEN_LO = null;      // y lo que contesto el servidor, para repintarlo sin volver a pedirlo

function pintaElResumen(yo) {
  var caja = $('resumen');
  if (!caja) return;
  var casa = ESTOY_EN || (yo && yo.empresa) || {};
  var clave = casa.clave || '';

  /* EN LA HOLDING, NADA (ver la decision 1 de arriba). Se vacia ademas de esconderse: si no, al
     bajar de KTORCE a EYGHT quedarian dentro los numeros de KTORCE, escondidos pero puestos, y
     cualquier cosa que volviera a enseñar la caja los sacaria otra vez. */
  if (esLaHolding(casa)) {
    caja.hidden = true;
    caja.textContent = '';
    return;
  }

  if (RESUMEN_DE === clave && RESUMEN_LO) { dibujaElResumen(RESUMEN_LO); return; }

  /* Casa nueva: se tira lo de la anterior ANTES de pedir, para que no se quede pintado lo de
     KTORCE mientras llegan los de Lanette. */
  RESUMEN_DE = clave;
  RESUMEN_LO = null;
  caja.textContent = '';
  caja.hidden = false;
  var esperando = document.createElement('p');
  esperando.className = 'resumenEspera';
  esperando.textContent = 'Mirando los números…';
  caja.appendChild(esperando);

  pide('resumen_empresa', {}, function (r) {
    /* SI YA NO ESTAMOS EN ESA CASA, NO SE PINTA. Tocar una empresa y cambiar de idea antes de que
       conteste el servidor es de lo mas normal en un movil, y sin esto los numeros de la primera
       aterrizarian en la portada de la segunda. */
    if (RESUMEN_DE !== clave) return;
    RESUMEN_LO = r;
    dibujaElResumen(r);
  });
}

function dibujaElResumen(r) {
  var caja = $('resumen');
  if (!caja) return;
  caja.textContent = '';

  if (!r || !r.ok) {
    /* UN "NO" SE DICE, PERO SIN ROBAR LA PANTALLA: una linea, no un cartel rojo. Lo que falla es
       un resumen; las fichas de debajo funcionan igual y es lo que el usuario venia a usar.
       `empresa_sin_datos` es la respuesta normal en las siete empresas que todavia no tienen
       hojas (lo manda `idSinDatosAun_` en `identidad.js`): ahi no hay nada roto y la portada ya
       lo explica con sus fichas apagadas, asi que no se dice nada y se esconde el hueco. El
       nombre se copio de esa funcion, no de memoria: con uno inventado, Futurey enseñaria una
       linea de error cada vez que se entra. */
    if (r && r.porque === 'empresa_sin_datos') { caja.hidden = true; caja.textContent = ''; return; }
    var mal = document.createElement('p');
    mal.className = 'resumenEspera';
    mal.textContent = (r && r.dilo) || 'No he podido traer los números.';
    caja.appendChild(mal);
    caja.hidden = false;
    return;
  }

  var espera = r.espera || [];
  var datos = r.datos || [];
  if (!espera.length && !datos.length) { caja.hidden = true; caja.textContent = ''; return; }

  /* LO QUE ESPERA, ARRIBA Y CON SU ROTULO. Son dos preguntas distintas -"¿tengo algo que hacer?"
     y "¿como va la empresa?"- y mezclarlas obliga a leerse las doce pastillas para encontrar la
     unica que pide algo. El rotulo solo sale si hay algo debajo: "Te esperan" sobre un hueco
     vacio es peor que no decir nada. */
  if (espera.length) {
    caja.appendChild(rotuloDelResumen('Te esperan'));
    caja.appendChild(rejillaDePastillas(espera));
  }
  if (datos.length) {
    caja.appendChild(rotuloDelResumen(espera.length ? 'Y así va la casa' : 'Así va la casa'));
    caja.appendChild(rejillaDePastillas(datos));
  }
  caja.hidden = false;
}

function rotuloDelResumen(texto) {
  var p = document.createElement('p');
  p.className = 'rotuloResto';         // el mismo que separa las rejillas del menu: una sola forma
  p.textContent = texto;
  return p;
}

function rejillaDePastillas(lista) {
  var rej = document.createElement('div');
  rej.className = 'rejillaPastillas';
  for (var i = 0; i < lista.length; i++) rej.appendChild(pastilla(lista[i]));
  return rej;
}

/* UNA PASTILLA. Se monta con `createElement` y `textContent`, nunca con innerHTML, y no es
   casualidad: el rotulo y la letra pequeña los arma el servidor a partir de lo que hay escrito en
   las hojas -nombres de obra, de proveedor, de persona-, o sea texto que escribe gente. Es la
   misma regla que ya tienen las obras y la mesa.
   LLEVA A SU PANTALLA SI LA TIENE. Un numero que pide atencion y no se puede tocar obliga a
   buscar la ficha correspondiente ahi abajo; tocandolo se va derecho. Las que no llevan a ningun
   sitio -las que no se pudieron leer- se montan como `div`, no como boton apagado: un boton que
   no hace nada invita a pulsarlo. */
function pastilla(c) {
  var vista = String(c.vista || '');
  var caja = document.createElement(vista ? 'button' : 'div');
  if (vista) {
    caja.type = 'button';
    caja.onclick = function () { location.hash = '#' + vista; };
  }
  caja.className = 'pastilla' + (c.espera ? ' pastillaEspera' : '');
  caja.style.setProperty('--tono', 'var(--' + (c.tono || 'cJarvis') + ')');

  var v = document.createElement('span');
  v.className = 'pastillaValor';
  v.textContent = String(c.valor === undefined ? '' : c.valor);
  caja.appendChild(v);

  var q = document.createElement('span');
  q.className = 'pastillaQue';
  q.textContent = String(c.que || '');
  caja.appendChild(q);

  if (c.de) {
    var d = document.createElement('span');
    d.className = 'pastillaDe';
    d.textContent = String(c.de);
    caja.appendChild(d);
  }
  return caja;
}

/* Una ficha del resto de la casa: dibujo, nombre y para que sirve, con el color de su sitio.
   `apagada` son las que todavia no estan hechas: se enseñan igual, porque esconderlas seria
   prometer menos de lo que va a haber, pero no se pueden pulsar. */
/* EL TERCER ARGUMENTO ES LA SEÑAL (19-12-2026): cuantas cosas esperan detras de esa puerta.
   Eric eligio "correo y señal": el correo avisa fuera y esto avisa dentro, para no tener que abrir
   la pantalla a ver si hay algo.
   SE PINTA SOLO SI HAY ALGO. Un cero en un circulo es ruido: la ausencia de señal ya dice que no
   hay nada, y ademas un "0" rojo se lee como un error. */
function fichaDePuerta(p, apagada, senal) {
  var tono = p.tono ? 'var(--' + p.tono + ')' : 'var(--aviso)';
  var dibujo = ICONOS[p.icono] || '';
  var n = Math.floor(Number(senal));
  var hayS = isFinite(n) && n > 0;
  return '<button class="ficha" type="button" style="--tono:' + tono + '"' +
         (apagada ? ' disabled' :
            (p.vista ? ' data-vista="' + p.vista + '"' : ' data-donde="' + p.donde + '"')) +
         '>' +
           (dibujo ? '<span class="fichaIcono"><svg viewBox="0 0 24 24" aria-hidden="true">' +
                     dibujo + '</svg></span>' : '') +
           /* El numero va con su texto al lado para quien no ve la pantalla: un "3" suelto en un
              lector de pantalla no dice de que son tres. Por eso el `aria-label` lleva la frase
              entera y el circulo se marca como decorativo. */
           (hayS ? '<span class="fichaSenal" aria-label="' +
                   (n === 1 ? '1 cosa esperando' : n + ' cosas esperando') + '" role="img">' +
                   '<span aria-hidden="true">' + (n > 99 ? '99+' : n) + '</span></span>' : '') +
           '<span class="fichaQue">' + p.que + '</span>' +
           /* La letra pequeña puede faltar (16-12-2026): si la puerta no trae `de`, no se pinta
              el hueco. Antes se pintaba siempre y una puerta sin texto habria dejado un renglon
              vacio debajo del nombre, o un "undefined" si alguien quitaba el campo. */
           (p.de ? '<span class="fichaDe">' + p.de + '</span>' : '') +
         '</button>';
}

/* ====================================================================== LAS PANTALLAS DE DENTRO

   Cada una dice como se llama, que es, y una funcion que llena su cuerpo. Añadir una pantalla
   nueva es añadir una entrada aqui y su puerta arriba: ni un archivo, ni otro login, ni otra copia
   del codigo de hablar con el servidor. */
var VISTAS = {
  torre:   { que: 'La torre', de: 'Las ocho plantas y el estado de cada empresa', llena: llenaTorre },
  agenda:  { que: 'Agenda',  de: 'Visitas y montajes', llena: llenaAgenda },
  accesos: { que: 'Accesos', de: 'Quien entra, a que empresa y con que papel', llena: llenaAccesos },
  obras:   { que: 'Obras',   de: 'Lo que hay en marcha y lo que falta', llena: llenaObras },
  facturas: { que: 'Facturas', de: 'Lo que falta por cobrar y por pagar', llena: llenaFacturas },
  tareas:   { que: 'Tareas',   de: 'Lo que hay que hacer', llena: llenaTareas },
  pedidos:  { que: 'Pedidos',  de: 'Lo que se ha pedido a cada proveedor', llena: llenaPedidos },
  agentes:  { que: 'Los agentes', de: 'Quien trabaja de noche y si alguno se ha caido', llena: llenaAgentes },
  mesa:     { que: 'Tu mesa', de: 'Documentos que esperan que decidas tu', llena: llenaMesa },
  ficha:    { que: 'Fichar',  de: 'Entrada y salida de hoy', llena: llenaFicha },
  fichajes: { que: 'Fichajes', de: 'Quien ha entrado y cuando', llena: llenaFichajes },
  /* Las dos vacaciones comparten pintor y cambian solo a quien le piden los datos: si fueran dos
     pantallas distintas, al mes una enseñaria los dias de otra forma que la otra. */
  vacaciones:    { que: 'Vacaciones', de: 'Pedidas y aprobadas',
                   llena: function (c) { llenaVacaciones('vacaciones_todas', c); } },
  mis_vacaciones:{ que: 'Mis vacaciones', de: 'Los dias que has pedido',
                   llena: function (c) { llenaVacaciones('mis_vacaciones', c); } },
  mi_parte:      { que: 'Mi trabajo de hoy', de: 'Marcar lo hecho y contar como fue',
                   llena: function (c) { llenaParte(c); } },
  personal:      { que: 'La gente, hoy', de: 'Quien esta dentro y como va el dia',
                   llena: function (c) { llenaPersonal(c); } },
  jarvis:   { que: 'Hablar con EYWA', de: 'El mismo de siempre, aqui dentro', llena: llenaJarvis }
};

function menu() {
  $('pantalla').hidden = true;
  $('dentro').hidden = false;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  /* LAS FICHAS, OTRA VEZ, PORQUE LA CASA PUEDE HABER CAMBIADO (20-12-2026). Hasta hoy esto no
     estaba y el fallo no se veia: `pinta()` dibuja las fichas UNA VEZ, al entrar en la aplicacion,
     asi que al bajar de la torre a una empresa seguias viendo el menu de la casa anterior. Con la
     holding ya separada de las empresas se notaria a la primera. */
  if (YO) pintaLasFichas(YO);
  /* Y LA TORRE, QUE EN EYGHT VA AQUI DENTRO.
     EL ORDEN DE ESTAS LLAMADAS NO PINTA NADA, y conviene no confundirse: lo que se ve primero en
     pantalla lo fija el HTML de `monta()` -ahi estan `inicioJarvis`, `inicioTorre` y `puertas`, en
     ese orden-, no el orden en que se llenan. Cada una llena su hueco, y pueden ir como quieran. */
  if (YO) torreEnLaPortada(YO);
  /* Y LOS NUMEROS DE LA CASA (27-12-2026). Va aqui, con las fichas y la torre, porque es parte de
     la portada y tiene que cambiar cuando cambia la casa. Pedir no pide mas que la primera vez
     por empresa: lo demas lo repinta de memoria (ver `pintaElResumen`). */
  if (YO) pintaElResumen(YO);

  colocaElOrbe();
}

function abrePantalla(nombre) {
  var v = VISTAS[nombre];
  if (!v) { menu(); return; }
  /* Y UNA PANTALLA ESCONDIDA AQUI NO SE ABRE POR EL HASH (23-12-2026). No es seguridad -eso esta
     en el servidor-: es que el boton atras del movil guarda el `#obras` de cuando estabas en
     KTORCE, y volver a el desde Lanette enseñaria una pantalla "Obras" vacia que no deberia estar.
     Vuelve al menu, igual que con una vista que no existe. Funciona para `obras` y `pedidos`
     porque la puerta y la vista se llaman igual; si algun dia se esconde una que no, hay que
     mirar tambien su otro nombre. */
  var plantaAhora = MENU_POR_PLANTA[Number((ESTOY_EN || (YO && YO.empresa) || {}).planta)];
  if (plantaAhora && plantaAhora.quita && plantaAhora.quita.indexOf(nombre) >= 0) { menu(); return; }

  /* CON EL ROTULO DE ESTA CASA (23-12-2026). Sin esto, en Futurey la ficha diria "Proyectos" y la
     cabecera de dentro seguiria diciendo "Obras": el rotulo de la ficha sale de `PUERTAS` y el de
     la pantalla de `VISTAS`, que son dos listas. Pasan las dos por la misma funcion a proposito. */
  v = comoSeLlamaAqui(nombre, v);
  /* Cada pantalla se abre como la primera vez. Si no, uno se va a mirar la semana pasada de los
     fichajes, vuelve al rato y la app le enseña otra vez la semana pasada como si fuera esta:
     el numero de horas seria de otros dias y no lo diria nada. */
  if (nombre === 'fichajes') FICHAJES_ATRAS = 0;
  $('problema').hidden = true;
  $('dentro').hidden = true;
  $('bajo').hidden = true;                 // el "Hola, Eric" es del menu, no de cada pantalla
  $('pantalla').hidden = false;
  $('pantallaQue').textContent = v.que;
  /* Lo mismo que en la ficha: sin `de` no se escribe un punto suelto. */
  $('pantallaDe').textContent = v.de ? v.de + '.' : '';
  $('pantallaCuerpo').textContent = '';
  esperando('pantallaCuerpo');
  /* LA TORRE NO PUEDE ESTAR EN DOS SITIOS A LA VEZ. Dibuja la ciudad en un lienzo con nombre, y si
     la portada de EYGHT ya tiene la suya, abrir #torre -por un enlace guardado, por ejemplo- dejaba
     dos lienzos llamados igual en la misma pagina: el dibujo se iria a uno de los dos y no hay
     forma de saber a cual. Se vacia la de la portada; `menu()` la vuelve a montar al salir. */
  if (nombre === 'torre') {
    var arriba = $('inicioTorre');
    var arribaCiudad = $('inicioCiudad');     // y aqui es donde esta ahora el lienzo
    if (arriba) { arriba.textContent = ''; TORRE_EN_LA_PORTADA = null; }
    if (arribaCiudad) arribaCiudad.textContent = '';
  }
  window.scrollTo(0, 0);
  v.llena();
  /* Y EL ORBE SE VIENE. Despues de `v.llena()` y no antes: hay pantallas que vacian el cuerpo al
     recibir la respuesta del servidor, y el orbe vive fuera de ese cuerpo justamente por eso. */
  orbeChico(nombre !== 'jarvis');
}

/* Mudar el orbe al rincon, o devolverlo. `si` es false en el menu y en la charla, donde el orbe ya
   esta grande: mudarlo ahi lo dejaria pequeño y el canvas grande muerto.
   NO REVIENTA SI NO HAY ORBE: `orbe.js` puede no haber cargado -esta en la lista de scripts, pero
   una pagina a medio cargar o un movil con poca cobertura es cosa de todos los dias-, y entonces
   esto no hace nada y la aplicacion sigue entera. Es la misma regla que en `llenaJarvis`. */
function orbeChico(si) {
  var caja = $('orbeFlotante');
  if (!caja) return;
  if (!si) { caja.hidden = true; return; }
  var lienzo = $('orbeChico');
  if (!lienzo) { caja.hidden = true; return; }
  /* SE MONTA AQUI SI TODAVIA NO EXISTE (23-12-2026). Hasta hoy el orbe nacia siempre en
     `llenaJarvis`, porque el rincon solo se usaba estando ya dentro de una pantalla. Desde que la
     portada de EYGHT manda el orbe al rincon, esta puede ser la PRIMERA vez que se pinta: sin
     esto, `!ORBE` escondia la caja y la portada se quedaba sin orbe ninguno.
     Si `orbe.js` no ha cargado no se finge nada: se esconde, igual que antes. */
  if (!ORBE && typeof montaOrbe === 'function') ORBE = montaOrbe(lienzo);
  if (!ORBE) { caja.hidden = true; return; }
  caja.hidden = false;
  ORBE.mudate(lienzo);
  lienzo.onclick = tocarElOrbeDelRincon;
}

/* EL ORBE DEL RINCON ESCUCHA DONDE ESTES (26-12-2026).
 *
 * HASTA HOY ESTO ERA `location.hash = '#jarvis'`: tocarlo te llevaba a la charla, y era lo
 * razonable mientras la portada tuviera su orbe grande con el cajon de escribir. Pero esta misma
 * noche el orbe grande se fue de las portadas, y entonces hablarle pasaba a costar un cambio de
 * pantalla: justo al reves de lo que Eric pidio. Sus palabras: *"el orbe en pequeño te va
 * hablando si tienes el micro activo y se va moviendo por dentro según lo que le dices"*.
 *
 * ASI QUE AHORA ESCUCHA AQUI MISMO, sin salir de donde estas, y lee la respuesta en voz alta -por
 * eso `true` en `preguntaleAJarvis`: se pregunto hablando-. La conversacion se apunta igual en
 * CHARLA, asi que al entrar luego en "Hablar con EYWA" esta entera y escrita.
 *
 * SIN MICROFONO SE SIGUE YENDO A LA CHARLA, que es donde esta el cajon de escribir: un navegador
 * sin reconocimiento de voz no puede quedarse sin forma de hablarle. Se va por el hash y no a
 * mano, para que el boton de atras del movil devuelva a la pantalla de antes. */
function tocarElOrbeDelRincon() {
  var diQue = function (q) { var r = $('rotuloRincon'); if (r) r.textContent = q || ''; };
  if (!VOZ && typeof montaVoz === 'function') VOZ = montaVoz();
  if (!VOZ || !VOZ.puedeOir) { location.hash = '#jarvis'; return; }

  /* Tocar mientras anda en algo es para pararlo, igual que en la charla. */
  if (VOZ.escuchando()) { VOZ.para(); diQue(''); return; }
  if (ORBE && ORBE.modo() === 'hablando') {
    VOZ.callar(); ORBE.modo('listo'); diQue('');
    return;
  }
  if (ORBE && ORBE.modo() === 'pensando') return;   // ya esta preguntando: dos veces, no

  if (ORBE) ORBE.modo('oyendo');
  diQue('Te escucho');
  VOZ.escucha({
    alOir: function () { if (ORBE) ORBE.golpe(0.25); },
    alEntender: function (dicho) {
      preguntaleAJarvis(dicho, true, function (que) {
        if (que === 'pensando')   diQue('Pensando');
        if (que === 'contestado') diQue('');
        if (que === 'hablando')   diQue('Tocame para callarme');
        if (que === 'listo')      diQue('');
      });
    },
    alAcabar: function (dicho) {
      if (!dicho) { if (ORBE) ORBE.modo('listo'); diQue('No te he oido'); setTimeout(function () { diQue(''); }, 2500); }
    },
    alFallar: function (porque) {
      if (ORBE) ORBE.modo('listo');
      /* SIN PERMISO NO SE INSISTE: se le lleva a la charla, donde puede escribirle. Quedarse
         aqui diciendo "no me dejas" en un rotulo de dos lineas seria dejarle sin salida. */
      if (porque === 'not-allowed' || porque === 'service-not-allowed') {
        diQue('');
        location.hash = '#jarvis';
        return;
      }
      diQue('No te he podido oir');
      setTimeout(function () { diQue(''); }, 2500);
    }
  });
}

/* Mientras el servidor contesta hay que decir que se esta esperando. Una pantalla quieta y en
   blanco parece una aplicacion rota, y la gente la cierra antes de que llegue la respuesta. */
function esperando(donde) {
  var p = document.createElement('p');
  p.className = 'esperando';
  p.textContent = 'Un momento…';
  $(donde).appendChild(p);
}

/* EL CODIGO DEL ENLACE DE INVITACION (15-12-2026). Eric manda un enlace que acaba en
   `#entrar-ABC123...` y ese codigo es lo que permite a alguien nuevo entrar con su propio correo
   sin que nadie lo haya escrito antes en la hoja.

   VA EN EL `#` Y NO EN LA DIRECCION NORMAL, a proposito: lo que va detras del # no sale del
   navegador -no se manda al servidor de la pagina, no entra en los registros de GitHub ni en el
   "referer" de las imagenes-. Solo lo lee este codigo, y lo manda al portal por POST, que es como
   viaja todo lo demas aqui.

   SE GUARDA Y SE BORRA DE LA BARRA ENSEGUIDA: si se quedara escrito, acabaria en una captura de
   pantalla, en un favorito o en el historial de un movil prestado. Y ademas el router confundiria
   el codigo con el nombre de una pantalla. */
var INVITACION = '';

function cogeLaInvitacion() {
  var h = String(location.hash || '').replace(/^#/, '');
  var m = /^entrar-([A-Za-z0-9]{8,64})$/.exec(h);
  if (!m) return;
  INVITACION = m[1];
  /* `replaceState` y no `location.hash = ''`: asi no se añade una entrada al historial y el boton
     de atras del movil no devuelve al enlace con el codigo dentro. */
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {
    location.hash = '';
  }
}

/* El router. Lo unico que hay detras del # es el nombre de una pantalla. */
function alHash() {
  var n = String(location.hash || '').replace(/^#/, '');
  if (!n) { menu(); return; }
  if (!YO) return;                         // todavia no ha entrado: se abrira al entrar
  abrePantalla(n);
}

/* ------------------------------------------------------------------------------------ LA AGENDA

   Enseña lo que hay en el calendario de Google. Las horas y los dias los calcula EL SERVIDOR
   (agenda.js), que sabe en que huso vive la empresa; aqui solo se escriben bonito. */
var DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
             'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var AGENDA_DIAS = 7;

function nombreDelDia(iso, hoyIso) {
  if (!iso) return '';
  if (iso === hoyIso) return 'Hoy';
  var p = String(iso).split('-');
  /* Se construye con numeros y no con new Date('2026-12-12'), que un navegador entiende en UTC y
     otro en local, y entonces el dia baila. */
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  var h = String(hoyIso || '').split('-');
  if (h.length === 3) {
    var manana = new Date(Number(h[0]), Number(h[1]) - 1, Number(h[2]) + 1);
    if (d.getTime() === manana.getTime()) return 'Mañana';
  }
  return DIAS_SEMANA[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()];
}

/* "viernes 11". Va detras de Hoy y de Mañana, que dicen cuando pero no QUE DIA, y para quedar con
   alguien hace falta el dia: "mañana" por la noche ya es otra cosa. Los dias de mas adelante ya
   lo llevan en el nombre, asi que no se repite. */
function fechaCorta(iso) {
  var p = String(iso || '').split('-');
  if (p.length !== 3) return '';
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  return DIAS_SEMANA[d.getDay()] + ' ' + d.getDate();
}

/* La direccion, para abrirla en el mapa de un toque. Eric va a visitas con el movil en la mano:
   copiar la calle a mano en el coche no lo hace nadie. Se abre en una pestaña aparte para no
   perder la agenda, y con noopener, que es lo que impide que la pagina de destino toque esta. */
function enlaceAlMapa(donde) {
  var a = document.createElement('a');
  a.className = 'donde';
  a.textContent = donde;
  a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(donde);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  return a;
}

/* Cuantas citas seguidas hay del mismo dia. Las manda ordenadas el calendario, asi que basta con
   contar hacia delante: no se reordena nada aqui para no inventar un orden distinto al de Google. */
function cuantasEseDia(citas, desde) {
  var n = 0;
  for (var i = desde; i < citas.length && citas[i].dia === citas[desde].dia; i++) n++;
  return n;
}

function llenaAgenda() {
  pide('agenda_ver', { dias: AGENDA_DIAS }, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir la agenda.';
      cuerpo.appendChild(mal);
      return;
    }
    cuerpo.appendChild(botonesDeCuanto());
    var sig = laSiguiente(r.citas || [], r.ahora);
    if (sig) pintaLoSiguiente(cuerpo, sig, r.ahora);
    pintaCitas(cuerpo, r);
  });
}

function botonesDeCuanto() {
  var caja = document.createElement('div');
  caja.className = 'cuanto';
  var opciones = [[1, 'Hoy'], [7, '7 días'], [31, 'Un mes']];
  for (var i = 0; i < opciones.length; i++) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = opciones[i][1];
    b.setAttribute('aria-pressed', opciones[i][0] === AGENDA_DIAS ? 'true' : 'false');
    b.onclick = (function (dias) {
      return function () {
        if (dias === AGENDA_DIAS) return;
        AGENDA_DIAS = dias;
        $('pantallaCuerpo').textContent = '';
        esperando('pantallaCuerpo');
        llenaAgenda();
      };
    })(opciones[i][0]);
    caja.appendChild(b);
  }
  return caja;
}

/* CUAL ES LA SIGUIENTE. Es lo primero que se busca al abrir una agenda, y hasta ahora habia que
   leerse la lista entera para encontrarla: las citas empiezan en el principio de HOY, asi que la
   primera de la lista puede ser de esta mañana y estar ya pasada.

   La hora de ahora la manda el servidor, no la coge del movil: un movil con el reloj mal daria
   por pasada una visita que no lo esta.

   Se busca la primera que NO HAYA ACABADO. Una reunion empezada hace diez minutos sigue siendo
   lo que toca ahora; la de las nueve, a las once, ya no. Las de todo el dia no se eligen: no
   responden a "que toca ahora" y taparian a la visita de las cinco. */
function laSiguiente(citas, ahora) {
  if (!ahora) return null;
  for (var i = 0; i < citas.length; i++) {
    var c = citas[i];
    if (c.todoElDia || !c.acaba) continue;
    if (c.acaba > ahora) return c;
  }
  return null;
}

/* "ahora", "en 20 min", "en 3 h", "mañana". Lo justo para saber si hay que salir corriendo. */
function dentroDeCuanto(empieza, ahora) {
  var m = Math.round((empieza - ahora) / 60000);
  if (m <= 0) return 'ahora';
  if (m < 60) return 'en ' + m + ' min';
  var h = Math.round(m / 60);
  if (h < 24) return 'en ' + h + (h === 1 ? ' hora' : ' horas');
  var d = Math.round(h / 24);
  return d === 1 ? 'mañana' : 'en ' + d + ' días';
}

function pintaLoSiguiente(cuerpo, c, ahora) {
  var caja = document.createElement('div');
  caja.className = 'siguiente';

  var cuando = document.createElement('p');
  cuando.className = 'siguienteCuando';
  cuando.textContent = dentroDeCuanto(c.empieza, ahora) + ' · ' + c.cuando;
  caja.appendChild(cuando);

  var que = document.createElement('p');
  que.className = 'siguienteQue';
  que.textContent = c.titulo || '(sin título)';   // lo escribe otro: texto, nunca HTML
  caja.appendChild(que);

  if (c.donde) caja.appendChild(enlaceAlMapa(c.donde));
  cuerpo.appendChild(caja);
}

function pintaCitas(cuerpo, r) {
  var citas = r.citas || [];
  if (!citas.length) {
    var nada = document.createElement('p');
    nada.className = 'nada';
    nada.textContent = AGENDA_DIAS === 1
      ? 'Hoy no tienes nada apuntado.'
      : 'No hay nada apuntado en ' + (AGENDA_DIAS === 7 ? 'los próximos 7 días' : 'un mes') + '.';
    cuerpo.appendChild(nada);
    return;
  }

  var dia = null, caja = null;
  for (var i = 0; i < citas.length; i++) {
    var c = citas[i];
    if (c.dia !== dia) {
      dia = c.dia;
      var h = document.createElement('p');
      h.className = 'dia' + (dia === r.desde ? ' hoy' : '');
      var nombre = document.createElement('span');
      var como = nombreDelDia(dia, r.desde);
      nombre.textContent = como;
      if (como === 'Hoy' || como === 'Mañana') {
        var suDia = document.createElement('span');
        suDia.className = 'suDia';
        suDia.textContent = ' · ' + fechaCorta(dia);
        nombre.appendChild(suDia);
      }
      var cuenta = document.createElement('span');
      cuenta.className = 'cuantas';
      var n = cuantasEseDia(citas, i);
      cuenta.textContent = n === 1 ? '1 cita' : n + ' citas';
      h.appendChild(nombre);
      h.appendChild(cuenta);
      cuerpo.appendChild(h);

      caja = document.createElement('div');
      caja.className = 'tarjeta';
      cuerpo.appendChild(caja);
    }

    var fila = document.createElement('div');
    fila.className = 'cita';

    var cuando = document.createElement('div');
    cuando.className = 'cuando';
    cuando.textContent = c.cuando || '';          // lo calcula el servidor
    fila.appendChild(cuando);

    var texto = document.createElement('div');
    texto.className = 'deQue';
    var que = document.createElement('div');
    que.className = 'que';
    /* EL TITULO Y EL SITIO LOS ESCRIBE OTRO: cualquiera que mande una invitacion. Se pintan con
       textContent, nunca con innerHTML, o una cita con codigo dentro se ejecutaria aqui. */
    que.textContent = c.titulo || '(sin titulo)';
    texto.appendChild(que);
    if (c.donde) texto.appendChild(enlaceAlMapa(c.donde));
    fila.appendChild(texto);
    caja.appendChild(fila);
  }
}

/* ------------------------------------------------------------------------------------- LA TORRE

   LAS OCHO PLANTAS Y LA HOLDING, Y DESDE AQUI SE ELIGE EN CUAL ESTAS  (14-12-2026)

   DE DONDE SALE. Eric: *"cuando yo entro con mi email, siempre entro en eyght world, y tengo que
   tener la opcion de elegir por empresa, que tenga como una pagina principal, y ver a Jarvis, el
   panel de la holding, y las 8 empresas, una vez elijo una o la otra, entro al panel de cada una,
   para ver la parte de empleados de cada una, vacaciones trabajadores, numeros de cada empresa"*.

   POR QUE ENTRABA SIEMPRE EN EYGHT, que es lo que hay que entender antes de tocar nada: el
   servidor, para el jefe, devuelve `empresa: EYGHT` fija y `empresas: todas` (identidad.js,
   idQuienSoy_). O sea que la lista de las ocho YA LLEGABA al navegador; lo que no habia era
   pantalla donde elegir. Por eso esto NO toca el servidor: lo que falta es de este lado.

   NO SE INVENTAN EMPRESAS. Se pintan las ocho plantas porque son ocho, pero solo llevan nombre
   las que el servidor manda. Las demas salen como PLANTA LIBRE, apagadas y sin poder pulsarlas.
   El dia que Eric de de alta una, aparece aqui sola: no hay que volver a tocar esta pagina.

   LAS MISMAS FICHAS DE COLORES DEL MENU, y esto lo pidio Eric en cuanto vio la primera version,
   que eran bandas apiladas como un edificio: *"me gustaba mucho la manera que habia antes para
   elegir cada recuadro, de diferentes colores, eso mantenlo pero con cada empresa, y dentro de
   cada empresa, lo que elijas, tambien de esa manera, que era bonito y super facil y
   entendible"*. Asi que una empresa se elige igual que se elige una pantalla: misma rejilla,
   misma ficha, mismo gesto. Lo que cambia es el color, que aqui lo pone LA EMPRESA (su columna
   `color` en la hoja) en vez de la paleta de la casa. Y dentro de una empresa el menu de siempre
   ya son esas mismas fichas, asi que eso no hubo que tocarlo.

   La planta baja va aparte, debajo y con su rotulo: la holding no es una empresa mas.

   LO QUE ESTA PANTALLA NO HACE TODAVIA, y conviene que este escrito para no prometerlo: no trae
   los numeros de cada empresa. Entrar en una cambia la casa en la que estas -el nombre, el logo,
   el color y lo que se ve en el menu-, pero las pantallas de dentro siguen leyendo de la hoja de
   KTORCE mientras el servidor no sepa filtrar por empresa. Eso es trabajo de servidor y va
   aparte. */

/* `donde` (20-12-2026): la torre tambien se pinta DENTRO de la portada de EYGHT, no solo como
   pantalla aparte. Eric: *"si entro en eyght world, ahi dentro tienen que estar las 8 empresas y el
   circulo, es dentro de eyght donde tienen que verse"*. Y es lo coherente: EYGHT World ES la torre,
   asi que una ficha "La torre" dentro de EYGHT era una puerta al sitio donde ya estas.
   DESDE EL 23-12-2026 NO HAY FICHA EN NINGUNA CASA: Eric la quito tambien de las empresas, y se
   vuelve al inicio con el boton de la cabecera. Esta funcion sigue valiendo para los dos sitios
   -con `donde`, la portada de EYGHT; sin `donde`, la pantalla #torre entera, a la que hoy solo se
   llega por el hash-, y por eso no se simplifica. */
/* `dondeCiudad` es opcional y solo lo usa la portada de EYGHT: alli el circulo va arriba, al lado
   del orbe, y aqui abajo quedan los rotulos y las fichas. Sin ese segundo sitio -la pantalla La
   torre entera- todo va seguido en `cuerpo`, como siempre. */
function llenaTorre(donde, dondeCiudad) {
  var cuerpo = donde || $('pantallaCuerpo');
  cuerpo.textContent = '';
  if (dondeCiudad) dondeCiudad.textContent = '';

  if (!YO || !YO.empresas || !YO.empresas.length) {
    var mal = document.createElement('p');
    mal.className = 'aviso';
    mal.textContent = 'No tengo la lista de empresas. Vuelve a entrar.';
    cuerpo.appendChild(mal);
    return;
  }

  var porPlanta = {};
  for (var i = 0; i < YO.empresas.length; i++) {
    var e = YO.empresas[i];
    porPlanta[Number(e.planta) || 0] = e;
  }

  var ahora = (ESTOY_EN || YO.empresa || {}).clave || '';

  /* EL CIRCULO, ARRIBA DEL TODO (17-12-2026). Va antes que las fichas porque es el mapa: se ve
     de un vistazo donde esta cada una. Si no cargara, debajo estan las fichas de siempre.

     Y YA NO LLEVA FRASE DEBAJO (25-12-2026). Hasta hoy, pegada al circulo, iba un parrafo que
     decia *"Toca una empresa para entrar en ella. Lo que veas en el menu sera suyo"*. Se puso el
     17-12 para explicar el dibujo, y se pego al circulo para que se mudara con el. Eric mando una
     foto de la app con esa frase tachada a mano y el 25-12 dijo ***"Quitala"***. Tiene razon: el
     circulo con las ocho empresas ya se entiende solo, y una linea que explica lo evidente roba
     sitio arriba, que es justo donde menos hay en un movil. Si algun dia hiciera falta volver a
     explicarlo, se pone aqui otra vez, no al principio del cuerpo: la explicacion es del dibujo. */
  var sitioCiudad = dondeCiudad || cuerpo;
  pintaLaCiudad(sitioCiudad, porPlanta);

  /* LA HOLDING PRIMERO, sola y con su rotulo: es la casa de todas, no una de las ocho. */
  if (porPlanta[0]) {
    cuerpo.appendChild(rotuloDeLaTorre('La holding'));
    var pb = document.createElement('div');
    /* LA HOLDING, ELLA SI, A LO ANCHO (20-12-2026, noche). Es una sola ficha y es la casa de
       todas: dejarla en un cuadradito con hueco vacio a la derecha la hace parecer una mas que
       se ha quedado coja. `rejillaUna` pone una sola columna. Las ocho de abajo NO la llevan. */
    pb.className = 'rejilla rejillaUna';
    pb.appendChild(fichaDeEmpresa(porPlanta[0], 0, ahora));
    cuerpo.appendChild(pb);
  }

  /* Y LAS OCHO, EN CUADRADOS (20-12-2026, noche). Tres vueltas hicieron falta. Primero iban de
     dos en dos; luego, a peticion suya, de una en una a fila entera; y viendolo colgado: *"las
     empresas tienen que verse como lo de acceso, cuadrado para cada empresa y que no ocupen tanto
     espcio, y recuerda el texto y el logo centrado"*.
     Tiene razon y el error fue mio por no mirar la pantalla entera: ocho filas de 58 px son casi
     500 px de scroll para ver ocho nombres, mientras la ficha de Accesos, que es del mismo menu,
     dice ocho palabras en un cuadrado. Dos cosas que hacen lo mismo no pueden tener dos formas.
     Asi que la misma rejilla que el resto del menu (dos columnas, tres desde 560 px) y sin
     `rejillaUna`: lo que cambia es que en estas el contenido va centrado. */
  cuerpo.appendChild(rotuloDeLaTorre('Las ocho plantas'));
  var rejilla = document.createElement('div');
  rejilla.className = 'rejilla';
  for (var p = 1; p <= 8; p++) rejilla.appendChild(fichaDeEmpresa(porPlanta[p], p, ahora));
  cuerpo.appendChild(rejilla);
}

/* --------------------------------------------------- EL CIRCULO DE LA CIUDAD  (17-12-2026)
 *
 * DE DONDE SALE. Eric, mirando La torre: *"no veo en ninguna pantalla el circulo de la ciudad
 * que construimos"*. No se habia perdido: el dibujo estaba entero en `web/urbanizacion.js`
 * -134 kb de lienzo a mano, sin una sola libreria- pero **solo lo cargaba la pagina de voz**.
 * La aplicacion nunca lo trajo. Y su sitio es este: las ocho casas en circulo son las mismas
 * ocho plantas que esta pantalla enseña en fichas.
 *
 * LAS FICHAS SE QUEDAN DEBAJO, y no es por no decidirme. El dibujo es bonito y se entiende de
 * un vistazo, pero en un movil estrecho una casa es pequeña para el dedo, y ademas tarda lo
 * que tarda en cargar. Las fichas entran siempre y nunca fallan. Arriba el mapa, debajo la
 * lista: se toca lo que se quiera.
 *
 * TRES COSAS HUBO QUE RESOLVER, y las tres estan contadas donde pasan:
 *   1. El dibujo traia pegado el marco del HUD (19 huecos) y REVENTABA donde no estaba. Ahora
 *      escribe en el vacio sin romperse (ver NADIE, en urbanizacion.js).
 *   2. Su lienzo se llamaba `casa`, que aqui YA ES el nombre de la empresa en la cabecera. Se
 *      le dice cual es con `window.LIENZO_CIUDAD`.
 *   3. El archivo se pide SOLO al entrar aqui, no al abrir la aplicacion: son 134 kb que no
 *      tiene por que pagar quien solo viene a fichar.
 *
 * LAS EMPRESAS LAS MANDA EL SERVIDOR, NO EL DIBUJO. `urbanizacion.js` trae dentro su propia
 * lista escrita a mano, y dejarla seria tener las empresas en dos sitios: el dia que Eric
 * cambie una en la hoja, el mapa seguiria diciendo lo de antes. Asi que antes de construir se
 * le pisan nombre y color con los de `YO.empresas`, y la planta que el servidor no manda se
 * apaga. */

/* LA HUELLA DEL DIBUJO. Se queda VACIA aqui a proposito: la rellena `publicar_web.js` al colgar,
   con los ocho primeros caracteres del sha256 del archivo, igual que hace con los `src` de las
   portadas. Sin ella, el movil que ya tiene la aplicacion instalada podria seguir sirviendo una
   copia vieja del dibujo y pareceria que el cambio no sirvio. Esa linea de abajo se busca TAL
   CUAL, asi que si se cambia hay que cambiarla tambien alli (el publicador se planta si no la
   encuentra, para que esto no se rompa en silencio). */
window.HUELLA_CIUDAD = 'efeafa48';

var CIUDAD = null;               /* window.URBANIZACION, cuando haya cargado */
var ciudadPedida = false;        /* para no pedir el archivo dos veces */
var ciudadViva = false;          /* si su reloj esta andando ahora mismo */
var LIENZO_DE_LA_CIUDAD = null;  /* el mismo lienzo en todas las visitas */
var ciudadEscucha = false;       /* para no enganchar el toque dos veces al mismo lienzo */
var PLANTAS_AHORA = {};          /* las empresas de la ultima vez que se pinto la torre */
var BOTON_SALIR_CASA = null;     /* el mismo boton en todas las visitas, como el lienzo */
var FICHA_ESTANCIA = null;       /* el cuadro de debajo del dibujo, donde se cuenta la estancia */
var AGENTES_POR_SALA = null;     /* {idDeSala: el agente del servidor}, null mientras no han llegado */
var agentesPedidos = false;      /* para no pedirlos en cada visita a La torre */
var agentesFallaron = false;     /* para no decir "estoy mirando" cuando ya no se esta mirando */

function pintaLaCiudad(cuerpo, porPlanta) {
  var caja = document.createElement('div');
  caja.className = 'ciudad';

  /* EL MISMO LIENZO SIEMPRE, no uno nuevo cada visita. El dibujo se queda con el lienzo que le
     den al cargar y pinta en ese; si al volver a La torre se le pusiera delante uno recien
     hecho, seguiria pintando en el viejo -que ya no esta en la pagina- y aqui se veria un
     cuadro vacio sin un solo error por ningun lado. Guardarlo y volver a colgarlo es mas
     barato que enseñarle a cambiar de lienzo, y deja menos sitio donde equivocarse. */
  if (!LIENZO_DE_LA_CIUDAD) {
    LIENZO_DE_LA_CIUDAD = document.createElement('canvas');
    LIENZO_DE_LA_CIUDAD.id = 'ciudadLienzo';
    LIENZO_DE_LA_CIUDAD.width = 1000;
    LIENZO_DE_LA_CIUDAD.height = 700;
    /* Que se lea en voz alta como lo que es, que un lienzo no dice nada por si mismo. */
    LIENZO_DE_LA_CIUDAD.setAttribute('role', 'img');
    LIENZO_DE_LA_CIUDAD.setAttribute('aria-label',
      'El circulo de EYGHT World: las ocho casas alrededor de la plaza');
  }
  caja.appendChild(LIENZO_DE_LA_CIUDAD);

  /* EL BOTON DE SALIR DE LA CASA (26-12-2026). Desde hoy un toque en una casa con interior entra
     DENTRO, y de dentro hay que poder salir. El dibujo trae su propio boton con el id `volver`,
     pero ese es de su pagina suelta y aqui no existe: `urbanizacion.js` resuelve los ids con
     `getElementById(id) || NADIE`, asi que su `marcoVista()` lo busca, no lo encuentra y sigue.
     Por eso el boton lo pone la aplicacion, con su propio id, y llama a `CIUDAD.salir()`.
     Nace escondido y lo enseña `miraSiEstamosDentro()`, que es quien sabe en que vista esta. */
  if (!BOTON_SALIR_CASA) {
    BOTON_SALIR_CASA = document.createElement('button');
    BOTON_SALIR_CASA.type = 'button';
    BOTON_SALIR_CASA.id = 'salirDeLaCasa';
    BOTON_SALIR_CASA.className = 'salirDeLaCasa';
    BOTON_SALIR_CASA.textContent = '← Salir de la casa';
    BOTON_SALIR_CASA.hidden = true;
    BOTON_SALIR_CASA.addEventListener('click', function () {
      if (CIUDAD && CIUDAD.salir) CIUDAD.salir();
      /* Se esconde a mano, sin esperar: la salida tarda 380 ms en terminar y hasta entonces
         `vista()` sigue diciendo 'dentro'. Luego se repasa hasta que el dibujo esté fuera de
         verdad, por si la salida no llegó a arrancar (el dibujo la ignora si hay otra transición
         en marcha) o la cámara va despacio porque el navegador pinta despacio. */
      BOTON_SALIR_CASA.hidden = true;
      esperaLaVista('conjunto');
    });
  }
  caja.appendChild(BOTON_SALIR_CASA);

  /* LA FICHA DE LA ESTANCIA (26-12-2026). Va DEBAJO del dibujo, no encima: lo que cuenta son
     varias lineas y tapando la casa no se ve donde has tocado. Nace escondida. */
  if (!FICHA_ESTANCIA) {
    FICHA_ESTANCIA = document.createElement('div');
    FICHA_ESTANCIA.className = 'fichaEstancia';
    FICHA_ESTANCIA.id = 'fichaEstancia';
    FICHA_ESTANCIA.hidden = true;
    /* Que un lector de pantalla lo cante al cambiar, que si no el toque no dice nada. */
    FICHA_ESTANCIA.setAttribute('role', 'status');
  }
  caja.appendChild(FICHA_ESTANCIA);
  cuerpo.appendChild(caja);

  arrancaLaCiudad(LIENZO_DE_LA_CIUDAD, porPlanta);
}

/* LOS AGENTES, PARA QUE LA CASA NO ESTE VACIA (26-12-2026).
 * Eric, el 19-11: *"me gustaría ver también una mansión con sus agentes moviéndose y ver cómo
 * trabajan, y si aprietas a cada 1 ves lo que está haciendo"*. En la aplicacion la casa salia
 * vacia porque nadie le pasaba los agentes al dibujo: `datos.agentes` nacia en una lista vacia y
 * `construir()` no colocaba a nadie.
 *
 * SE PIDEN UNA VEZ POR SESION, no en cada visita a La torre: son los mismos de la hoja y la
 * pantalla "Los agentes" ya los pide por su cuenta cuando se abre.
 *
 * EL FORMATO QUE ESPERA EL DIBUJO NO ES EL DEL SERVIDOR, y por eso se traduce aqui:
 *   agentes     [id, nombre, que, horario, donde, tipo, max]   tipo es 'Automático' o 'Manual'
 *   ejecuciones [cuando, idAgente, estado, cuantos, detalle]
 * Las ejecuciones se montan desde `r.agentes`, no desde `r.ultimas`: `ultimas` son solo las mas
 * recientes del sistema entero, y asi habria agentes sin su ultima y el semaforo los pintaria
 * como si nunca hubieran corrido. Cada agente ya trae la suya. */
function traeLosAgentes() {
  if (agentesPedidos) return;
  agentesPedidos = true;
  /* SI NO LLEGAN, HAY QUE DECIRLO. Sin esto la ficha se quedaba para siempre en "todavia estoy
     mirando", que es mentira en cuanto la peticion ha fallado. Se vio al probar en la cara de
     mentira, que no tiene servidor detras: 404 y el cuadro esperando eternamente. */
  setTimeout(function () { if (AGENTES_POR_SALA === null) agentesFallaron = true; }, 12000);
  pide('agentes_ver', {}, function (r) {
    if (!r || !r.ok || !r.agentes) { agentesFallaron = true; return; }
    AGENTES_POR_SALA = {};
    var filas = [], ejec = [];
    for (var i = 0; i < r.agentes.length; i++) {
      var a = r.agentes[i];
      AGENTES_POR_SALA[a.id] = a;
      filas.push([a.id, a.nombre, a.que, a.horario, a.donde,
                  a.aDemanda ? 'Manual' : 'Automático', a.maxHoras]);
      if (a.ultima) ejec.push([a.ultima, a.id, a.estado, '', a.detalle]);
    }
    if (CIUDAD && CIUDAD.datos) {
      CIUDAD.datos({ agentes: filas, ejecuciones: ejec });
      /* Volver a construir es lo que los coloca en sus estancias. Si estamos dentro no pasa
         nada: `construir()` no cambia de vista, solo rehace la lista de muñecos. */
      if (CIUDAD.construir) CIUDAD.construir();
    }
  });
}

/* ESPERAR A QUE LA CAMARA TERMINE, SIN ADIVINAR CUANTO TARDA (26-12-2026, por la noche).
 *
 * ESTO ESTABA MAL Y SE VIO PROBANDO. Hasta hace un rato, despues de tocar una casa se miraba la
 * vista dos veces, a los 600 y a los 1000 ms, contando con que la camara tarda 520 + 340. Al
 * volver a probarlo hoy el dibujo SI entraba -`vista()` decia 'dentro'- y el boton de salir se
 * quedaba escondido para siempre: los dos plazos se habian cumplido antes de tiempo.
 *
 * EL PORQUE ESTA EN `urbanizacion.js` y es lo que no se vio ayer: la transicion no avanza con el
 * reloj, avanza CUANDO SE PINTA (`pintar()` mira `Date.now()`, pero solo corre en cada fotograma).
 * Si el navegador pinta despacio -la pestaña de fondo, el movil ahorrando bateria, el dibujo
 * compartiendo el hilo con otra cosa- los 520 ms de camara son 520 ms DE DIBUJO, no de reloj, y
 * pueden ser tres segundos de los de verdad. Un plazo fijo no puede acertar con eso.
 *
 * ASI QUE SE MIRA HASTA QUE PASE, en vez de adivinar: cada 120 ms, hasta cuatro segundos, y se
 * para en cuanto la vista es la que se esperaba. Cuatro segundos es tope de seguridad, no de
 * paciencia: si en cuatro segundos la camara no ha terminado, es que no va a terminar, y entonces
 * se deja de mirar en vez de quedarse un temporizador corriendo toda la sesion. */
function esperaLaVista(laQueToca) {
  var intentos = 0;
  (function otraVez() {
    miraSiEstamosDentro();
    var ahora = (CIUDAD && CIUDAD.vista) ? CIUDAD.vista() : null;
    if (ahora === laQueToca) return;
    if (++intentos > 33) return;
    setTimeout(otraVez, 120);
  })();
}

/* ENSEÑAR O ESCONDER EL BOTON DE SALIR, segun donde este el dibujo (26-12-2026). */
function miraSiEstamosDentro() {
  if (!BOTON_SALIR_CASA) return;
  var dentro = !!(CIUDAD && CIUDAD.vista && CIUDAD.vista() === 'dentro');
  BOTON_SALIR_CASA.hidden = !dentro;
  if (!dentro && FICHA_ESTANCIA) FICHA_ESTANCIA.hidden = true;
  if (dentro && FICHA_ESTANCIA && FICHA_ESTANCIA.hidden) pistaDeLaCasa();
}

/* Lo que pone la ficha nada mas entrar, para que no quede un hueco mudo. */
function pistaDeLaCasa() {
  if (!FICHA_ESTANCIA) return;
  FICHA_ESTANCIA.hidden = false;
  FICHA_ESTANCIA.textContent = '';
  var p = document.createElement('p');
  p.className = 'estanciaPista';
  p.textContent = 'Pulsa cualquier estancia y te cuento quien trabaja ahi, que hace y como acabo '
                + 'la ultima vez.';
  FICHA_ESTANCIA.appendChild(p);
}

/* LA FICHA DE UNA ESTANCIA (26-12-2026). Lo que sale aqui NO me lo he inventado: lo pidio Eric el
 * 19-11-2026 (*"si aprietas a cada 1 ves lo que está haciendo"*) y es lo mismo que enseña su panel
 * de presencia — quien, que hace, horario, cuando fue la ultima vez y como acabo.
 *
 * EL AGENTE DE UNA ESTANCIA SE SABE POR EL ID, no por el nombre: en el dibujo el id de la sala ES
 * el id del agente ('retales' es el Almacen, 'pedido-equip' es Compras). Asi lo hizo el panel y
 * asi se queda, porque cambiarlo aqui dejaria los dos sitios diciendo cosas distintas.
 *
 * LO QUE NO SE INVENTA, y es la mitad de esta funcion: una estancia sin agente lo dice; si los
 * agentes todavia no han llegado del servidor, lo dice; y el centro de mando y la zona de descanso
 * no son de nadie a proposito. Una ficha en blanco haria pensar que esta rota. */
function cuentaLaEstancia(sala) {
  if (!FICHA_ESTANCIA || !sala) return;
  FICHA_ESTANCIA.hidden = false;
  FICHA_ESTANCIA.textContent = '';

  var tit = document.createElement('p');
  tit.className = 'estanciaNombre';
  tit.textContent = sala.nombre;
  FICHA_ESTANCIA.appendChild(tit);

  function linea(clase, texto) {
    var p = document.createElement('p');
    p.className = clase;
    p.textContent = texto;
    FICHA_ESTANCIA.appendChild(p);
  }

  /* Las dos que no son de ningun agente, y no es un fallo. */
  if (sala.id === '__centro') {
    linea('estanciaPista', 'De aqui salen los hilos a cada estancia. No trabaja nadie: es el '
                         + 'centro desde el que Jarvis los llama.');
    return;
  }
  if (sala.id === '__descanso') {
    linea('estanciaPista', 'Aqui se ponen los agentes que estan parados, esperando a que se les '
                         + 'pida algo.');
    return;
  }

  if (AGENTES_POR_SALA === null) {
    linea('estanciaPista', agentesFallaron
      ? 'No he podido mirar quien trabaja aqui. Vuelve a entrar en La torre dentro de un rato.'
      : 'Todavia estoy mirando quien trabaja aqui.');
    return;
  }

  var a = AGENTES_POR_SALA[sala.id];
  if (!a) {
    linea('estanciaPista', 'Esta estancia no tiene ningun agente asignado en la hoja.');
    return;
  }

  linea('estanciaQuien', a.nombre);

  /* El estado, y lo que va mal primero. Mismo criterio que la pantalla "Los agentes", para que
     las dos digan lo mismo del mismo agente. */
  var est;
  if (a.mal) est = 'Ha fallado · ' + cuandoCorto(a.ultima);
  else if (a.tarde && !a.ultima) est = 'No ha corrido nunca';
  else if (a.tarde) est = 'Sin noticias desde ' + cuandoCorto(a.ultima);
  else if (a.aDemanda) est = 'A demanda · ' + cuandoCorto(a.ultima);
  else est = 'Al dia · ' + cuandoCorto(a.ultima);
  linea(a.mal || a.tarde ? 'estanciaMal' : 'estanciaBien', est);

  if (a.que) linea('estanciaQue', a.que);
  if (a.mal && a.detalle) linea('estanciaDetalle', a.detalle);
  if (a.horario) linea('estanciaBajo', a.horario);
  if (a.donde) linea('estanciaBajo', 'Corre en ' + a.donde);
}

function arrancaLaCiudad(lienzo, porPlanta) {
  if (CIUDAD) { montaLaCiudad(lienzo, porPlanta); return; }
  if (ciudadPedida) return;          /* ya viene de camino */
  ciudadPedida = true;

  window.LIENZO_CIUDAD = 'ciudadLienzo';

  var s = document.createElement('script');
  /* La huella la pega `publicar_web.js` al colgar, igual que a los `src` de las portadas; aqui
     en el ordenador va vacia y se carga lo ultimo, que es lo que se quiere mientras se trabaja. */
  s.src = '../urbanizacion.js' + (window.HUELLA_CIUDAD ? '?v=' + window.HUELLA_CIUDAD : '');
  s.onload = function () {
    CIUDAD = window.URBANIZACION || null;
    if (!CIUDAD) { sinCiudad(lienzo, 'El dibujo ha cargado pero no se ha presentado.'); return; }
    montaLaCiudad(lienzo, porPlanta);
  };
  /* NI UN FALLO EN SILENCIO: si no carga, se dice y la pantalla sigue sirviendo con sus fichas. */
  s.onerror = function () {
    ciudadPedida = false;            /* que se pueda reintentar entrando otra vez */
    sinCiudad(lienzo, 'No he podido traer el dibujo de la ciudad. Las empresas las tienes debajo.');
  };
  document.head.appendChild(s);
}

function sinCiudad(lienzo, porque) {
  var caja = lienzo.parentNode;
  if (!caja) return;
  caja.textContent = '';
  var p = document.createElement('p');
  p.className = 'bajo';
  p.textContent = porque;
  caja.appendChild(p);
}

/* LA CIUDAD SIEMPRE EMPIEZA POR FUERA (25-12-2026).
   Eric mando una foto de la app: la cabecera decia *"EYGHT World"* y el dibujo de arriba era la
   PLANTA DE DENTRO de KTORCE -- Recepcion, Contabilidad, Archivo, Taller, Almacen--. Su pregunta:
   ***"Dice que estoy en eyght, y eso deberia ser ktorce no?"***. Tenia razon: en la portada de la
   holding lo que toca ver es el circulo con las ocho casas, nunca el interior de una.
   POR QUE PASABA. `urbanizacion.js` guarda su vista en una variable suya (`VISTA`) que vive
   mientras viva la pagina, y **`construir()` no la reinicia**. Ahi dentro se entra de dos maneras
   que no pasan por nuestro codigo: tocando dos veces la casa de KTORCE -- la unica que tiene
   interior-- y, sobre todo, POR VOZ: si en la charla suena "almacen", "taller", "despacho" o
   cualquier estancia, el dibujo entra en KTORCE el solo para enseñarla. Hecho eso, la vista se
   queda dentro para siempre, y al volver a la portada se pinta el interior debajo del rotulo de
   la holding. Reproducido en la maqueta antes de tocar nada: entrar, irse a otra pantalla, volver,
   y la vista seguia en 'dentro'.
   SE ARREGLA AQUI Y NO EN `urbanizacion.js`, que se regenera desde `jarvis_presencia.html` y
   perderia el parche (es la misma leccion del boton de Volver, 25-12). `salir()` es suyo y ya
   esta publicado; solo hay que acordarse de llamarlo. La animacion de salida dura 380 ms y la
   resuelve el reloj, que arranca tres lineas mas abajo. */
function montaLaCiudad(lienzo, porPlanta) {
  try {
    if (CIUDAD.vista && CIUDAD.salir && CIUDAD.vista() !== 'conjunto') CIUDAD.salir();
    lasEmpresasDeEric(porPlanta);
    CIUDAD.construir();
    tocarUnaCasa(lienzo, porPlanta);
    relojDeLaCiudad();
    /* Se vuelve a La torre siempre por fuera, así que el botón de salir empieza escondido. */
    miraSiEstamosDentro();
    traeLosAgentes();
  } catch (e) {
    /* La leccion del 3-12: un catch vacio deja una cosa rota durante semanas sin que nadie se
       entere. Si el dibujo no puede, que se vea que no puede. */
    console.error('La ciudad no ha podido pintarse:', e);
    sinCiudad(lienzo, 'El dibujo no ha podido con los datos. Las empresas las tienes debajo.');
  }
}

/* Las empresas del dibujo pasan a ser las del servidor, por numero de planta. */
function lasEmpresasDeEric(porPlanta) {
  var suyas = CIUDAD.EMPRESAS || [];
  for (var i = 0; i < suyas.length; i++) {
    var c = suyas[i];
    var mia = porPlanta[Number(c.planta)];
    if (mia) {
      c.nombre = mia.nombre || c.nombre;
      if (mia.color) c.color = mia.color;
      if (mia.hace) c.lema = mia.hace;
      c.ocupada = true;
      c.clave = mia.clave;            /* para saber en cual entrar cuando la toquen */
    } else if (Number(c.planta) !== 0) {
      /* Planta sin empresa: a oscuras. No me invento empresas, igual que las fichas. */
      c.ocupada = false;
      c.clave = null;
    }
  }
}

/* UN TOQUE EN UNA CASA ENTRA DENTRO DE LA CASA (26-12-2026). ANTES ENTRABA EN LA EMPRESA, y por
   eso se cambia: Eric lo probó en el móvil y dijo *"cuando aprieto en la casa de ktorce, no sale
   lo de dentro de la casa, me aparece el orbe en grande, no lo quiero así, quiero que en la
   página principal se vea el orbe"*. Lo que pasaba: el toque llamaba a `entraEnLaEmpresa`, la
   pantalla cambiaba a la portada de la empresa, allí ya no hay ciudad y el orbe se pone grande.
   Nunca se llegaba al interior.

   LO QUE HACE AHORA, y el orden importa:
     - casa CON interior (hoy sólo KTORCE, las que traen `dentro`) -> se entra DENTRO de la casa,
       en el mismo dibujo. La pantalla no cambia, así que el orbe se queda en su rincón.
     - casa SIN interior -> a su portada, como siempre. No hay nada dentro que enseñar.
     - ya estando dentro -> el toque es para las estancias, y de eso se encarga el propio dibujo.

   A LA PORTADA DE LA EMPRESA SE SIGUE YENDO POR SU FICHA DE ABAJO, que es la que hay desde el
   principio y no se toca. Un sitio para entrar en la casa y otro para entrar en la empresa. */
function tocarUnaCasa(lienzo, porPlanta) {
  /* Como el lienzo es el mismo en todas las visitas, engancharlo cada vez seria apilar oyentes:
     a la tercera, un toque entraria tres veces en la empresa. Se engancha UNA, y para que no se
     quede con la lista de empresas de la primera visita, lee la de ahora. */
  if (ciudadEscucha) { PLANTAS_AHORA = porPlanta; return; }
  ciudadEscucha = true;
  PLANTAS_AHORA = porPlanta;
  lienzo.addEventListener('click', function (ev) {
    if (!CIUDAD || !CIUDAD.empresaEn) return;
    var r = lienzo.getBoundingClientRect();
    /* El lienzo se enseña escalado por el CSS: hay que llevar el toque a sus coordenadas. */
    var x = (ev.clientX - r.left) * (lienzo.width / r.width);
    var y = (ev.clientY - r.top) * (lienzo.height / r.height);
    /* DENTRO, EL TOQUE ES DE LAS ESTANCIAS. El dibujo sabe cual se ha tocado, pero la ficha que
       lo cuenta vive en su pagina suelta y aqui no existe: por eso la pinta la aplicacion. */
    if (CIUDAD.vista && CIUDAD.vista() === 'dentro') {
      var S = null;
      try { S = CIUDAD.salaEn ? CIUDAD.salaEn(x, y) : null; } catch (e) { S = null; }
      if (S) cuentaLaEstancia(S);
      miraSiEstamosDentro();
      return;
    }
    var E = null;
    try { E = CIUDAD.empresaEn(x, y); } catch (e) { return; }
    if (!E || !E.clave) return;
    /* La casa que tiene interior se abre, y la pantalla no cambia. */
    if (E.dentro && CIUDAD.entrar) {
      CIUDAD.entrar(E);
      esperaLaVista('dentro');
      return;
    }
    var mia = PLANTAS_AHORA[Number(E.planta)];
    if (mia) entraEnLaEmpresa(mia);
  });
}

/* EL RELOJ NO SE MONTA AQUI, Y ESO COSTO VERLO.
   El primer intento llevaba su propio bucle de dibujo en esta pagina. Estaba de mas: al abrir la
   pagina de prueba se vio que `urbanizacion.js` YA arranca el suyo al cargar. O sea que habria
   habido dos pintando el mismo lienzo, el doble de trabajo para nada.
   Lo que SI faltaba era que aquel se parara: no lo hacia nunca, porque nacio en una pagina donde
   el lienzo esta puesto de principio a fin. Ahora se para solo cuando el lienzo se va de la
   pagina, y desde aqui solo hay que volver a pedirlo al entrar otra vez en La torre. */
function relojDeLaCiudad() {
  if (!CIUDAD || !CIUDAD.animar) return;
  CIUDAD.animar();
  ciudadViva = CIUDAD.andando ? CIUDAD.andando() : true;
}

function rotuloDeLaTorre(texto) {
  var r = document.createElement('p');
  r.className = 'rotuloResto';
  r.textContent = texto;
  return r;
}

/* LOS LOGOS QUE HAY EN CASA (20-12-2026, noche). Eric mando los dos y dijo: *"Los logos ponlos
 * en cada ficha si"*.
 *
 * POR QUE AQUI Y NO EN LA HOJA: el logo de una empresa lo sirve la hoja de empresas, en su
 * columna `logo`, y ese sigue mandando -si manana alguien pone ahi la direccion del suyo, gana
 * esa y esta tabla ni se mira-. Pero hoy la columna esta vacia y los dos logos que existen son
 * de la casa, estan en el repositorio y no van a cambiar de sitio. Esperar a llenar la hoja
 * para enseñarlos seria dejar las fichas sin cara por un tramite.
 *
 * La clave se compara en minusculas porque la hoja la escribe una persona. */
/* EL 8 CON LAS DOS BOLAS DENTRO (23-12-2026). Eric mando el dibujo sin decir nada, y no hacia
 * falta: era la respuesta a toda la discusion de ese dia. El 8 viejo era un trazo fino en verde y
 * azul oscuros y se perdia sobre el fondo; este es el MISMO 8, pero de madera clara y con las dos
 * bolas del mundo encajadas en los huecos. La madera tiene masa, asi que se lee sobre oscuro sin
 * recuadro, sin halo y sin nada detras: suelto, como la K de KTORCE. Tres intentos de tapar el
 * fondo y un cambio de dibujo para acabar donde habia que acabar, que es cambiando el dibujo.
 * El original (1086x1448, 1,6 MB) esta en `web/logos/`.
 *
 * Y EL 24-12-2026 ERIC LO CAMBIO POR EL DEL ICONO. Mando una foto de la app con este 8 rodeado:
 * *"es que pongas el logo nuevo de 8, no el antiguo"*. El "nuevo" es el del mundo con la galaxia
 * dentro, el mismo que lleva el icono del movil. El 23-12 se midio que sobre el verde oscuro de
 * la ficha ese se empastaba y el de madera se leia, y por eso se habia dejado este; Eric lo ha
 * visto puesto y quiere el otro igual, asi que manda el. El de madera se queda en `web/logos/`
 * por si vuelve. Hoy el de la ficha sale de:
 *   node Automatizacion/retoca_imagen.js escala
 *        web/logos/eyght_8_mundo_galaxia_2026-12-23_sin_fondo.png
 *        web/logo-eyght-8.png ancho=120 ajusta=1
 * y pesa 59 KB (120x206). `ajusta=1` le quita el aire de alrededor. */
var LOGOS_DE_CASA = { eyght: 'logo-eyght-8.png', ktorce: 'logo-ktorce.png' };

/* LOS LOGOS DE PIE, QUE NECESITAN MAS ALTO (23-12-2026).
 *
 * Todos los logos van SUELTOS en la ficha: son la marca y manda ella. Pero no todos tienen la
 * misma forma. La K de KTORCE es ancha y a 34 px de alto ya pesa lo suyo; el 8 de EYGHT es de
 * pie, mide 120 de ancho por 198 de alto, asi que al mismo alto ocupa casi la mitad y se queda
 * canijo al lado de la K. Con 44 px los dos pesan igual en la fila. Se vio poniendolos uno al
 * lado del otro, que es la unica forma de verlo.
 *
 * CUATRO INTENTOS HICIERON FALTA, Y NINGUNO ERA ESTO. El 8 viejo era un trazo fino en verde y
 * azul oscuros y se perdia sobre el fondo, asi que fui tapando el fondo cada vez mas:
 *   1) un cuadro claro solido detras -*"sin tanto color"*-;
 *   2) un halo redondo difuminado -*"en redondo no, como las otras empresas"*-;
 *   3) el recuadro de las demas pero cargado al 58% -*"a 8wall le has puesto un verde fuertisimo
 *      el recuadrito, no lo has difuminado, como hacen los otros"*-;
 *   4) cambiar el 8 por la bola del mundo, que al menos tiene masa.
 * Lo que fallaba no era el fondo: era el dibujo. Eric mando el 8 de madera con las dos bolas
 * dentro y se acabo el problema, sin recuadro y sin nada detras.
 *
 * SI MAÑANA OTRA EMPRESA TRAE UN LOGO DE PIE, se añade aqui su clave y ya esta. */
var LOGOS_DE_PIE = { eyght: true };

/* UN COLOR POR PLANTA (23-12-2026). Eric: *"cada una de un color como antes"*. Hasta ahora todas
 * las fichas de empresa caian al mismo verde, asi que la torre entera era de un color y no habia
 * forma de distinguirlas de un vistazo. Las fichas de las PANTALLAS si lo hacen desde el 11-12
 * -cada puerta con el suyo- y esto es lo mismo para las casas.
 *
 * SON LOS OCHO COLORES QUE YA USA LA CASA, los de `:root` en `puerta.css` (--cAgenda, --cObras,
 * --cFacturas...), no ocho inventados: la paleta ya estaba elegida y pasa contraste sobre el
 * fondo oscuro. Uno por planta, de la 0 a la 8.
 *
 * NO PISA EL COLOR DE LA HOJA: si la columna `color` de la empresa trae algo, manda ella, que es
 * como ha sido siempre. Esto es solo lo que se usa cuando no hay nada escrito, que es hoy. */
var COLOR_POR_PLANTA = ['#8FD98A',   // 0 · EYGHT World, la holding
                        '#E8BE72',   // 1 · KTORCE
                        '#7FC6F5',   // 2 · Futurey
                        '#C7A3F0',   // 3 · Lanette
                        '#F09A8C',   // 4
                        '#54C9A8',   // 5
                        '#F2C4DC',   // 6
                        '#E0C98F',   // 7
                        '#8FBF7F'];  // 8

function colorDeLaPlanta(numero) {
  return COLOR_POR_PLANTA[Number(numero) || 0] || '#8FD98A';
}

/* Y SU DIRECCION, CONTADA DESDE EL PROPIO SCRIPT, no desde la pagina. Un `../logo-eyght.png`
   acierta desde `/eyght/` y desde `/ktorce/`, pero `jarvis_voz.html` esta en la raiz y desde
   ahi ese `../` se sale del proyecto. El script siempre esta en `/puerta/puerta.js`, asi que
   desde el la cuenta sale igual se abra por donde se abra. Si no se puede averiguar, se vuelve
   al `../` de siempre, que es lo que valia hasta hoy. */
function enLaRaiz(archivo) {
  var dir = (typeof miScript === 'function' ? miScript() : '').split('?')[0];
  var carpeta = dir.replace(/\/puerta\/puerta\.js$/, '');
  if (!dir || carpeta === dir) return '../' + archivo;
  return carpeta + '/' + archivo;
}

/* Una empresa, con la MISMA ficha que una pantalla del menu: dibujo arriba, nombre y para que
   sirve. `e` puede no existir: entonces es una planta libre, se enseña igual -esconderla seria
   fingir que la torre tiene menos plantas de las que tiene- pero apagada y sin poder pulsarla. */
function fichaDeEmpresa(e, numero, claveAhora) {
  var f = document.createElement('button');
  f.className = 'ficha fichaEmpresa';
  f.type = 'button';

  if (!e) {
    f.disabled = true;
    f.style.setProperty('--tono', 'var(--linea)');
    f.appendChild(iconoDeFicha('torre'));
    f.appendChild(trozoDeFicha('fichaQue', 'Planta ' + numero));
    f.appendChild(trozoDeFicha('fichaDe', 'Libre, sin empresa todavía'));
    return f;
  }

  var aqui = String(e.clave).toLowerCase() === String(claveAhora).toLowerCase();
  f.style.setProperty('--tono', e.color || colorDeLaPlanta(numero));
  if (aqui) f.className += ' fichaAqui';
  f.onclick = function () { entraEnLaEmpresa(e); };

  /* Si la empresa tiene logo, el logo ES el dibujo: para eso lo tiene. Si no, un icono.
     El de la hoja manda; si no lo hay, se mira si es una de las de casa. */
  var suLogo = e.logo || LOGOS_DE_CASA[String(e.clave || '').toLowerCase()];
  if (suLogo) {
    var hueco = document.createElement('span');
    /* `fichaLogo` es lo que quita el recuadro y deja el logo suelto; `fichaLogoDePie` solo le
       sube el alto. Se mira la clave de la empresa y no el numero de planta: la forma es del
       dibujo, no del sitio que ocupa en la torre. */
    hueco.className = 'fichaIcono fichaLogo';
    if (LOGOS_DE_PIE[String(e.clave || '').toLowerCase()]) hueco.className += ' fichaLogoDePie';
    var img = document.createElement('img');
    img.alt = '';
    /* SI LA IMAGEN NO LLEGA, el icono de siempre. Una ficha sin nada donde va el dibujo parece
       una ficha rota; con el icono parece una empresa sin logo, que es la verdad. */
    img.onerror = function () {
      hueco.textContent = '';
      hueco.appendChild(dibujoSvg(numero === 0 ? 'torre' : 'casa'));
    };
    img.src = e.logo ? e.logo : enLaRaiz(suLogo);
    hueco.appendChild(img);
    f.appendChild(hueco);
  } else {
    f.appendChild(iconoDeFicha(numero === 0 ? 'torre' : 'casa'));
  }

  /* EL NOMBRE CORTO EN EL CUADRADO (20-12-2026, noche). Eric: *"quitas lo de key contract y dejas
     solo ktorce, igual en futurey, Lanette etc, para que no queden tan cargados los recuadros"*.
     En un cuadrado de 179 px, "KTORCE Key Contract" ocupa dos renglones y, con el logo encima y
     el oficio debajo, el recuadro se llena de letra. La primera palabra es como se llama cada
     una cuando se habla de ellas.
     LA HOLDING NO, y no es una excepcion caprichosa: va a lo ancho, le sobra sitio y es la unica
     fila de su rotulo, asi que ahi el nombre entero no carga nada.
     El nombre completo no se pierde: se queda en el `title`, que es lo que sale al dejar el raton
     encima. */
  var entero = e.nombre || e.clave || '';
  f.title = entero;
  f.appendChild(trozoDeFicha('fichaQue', numero === 0 ? entero : nombreCorto(entero)));
  f.appendChild(trozoDeFicha('fichaDe',
    aqui ? 'Estás aquí' : (e.hace || (numero === 0 ? 'La holding' : ''))));
  return f;
}

/* La primera palabra, que es como se llama a cada empresa de viva voz: "KTORCE Key Contract" es
   KTORCE, "Futurey Líder Homes" es Futurey y "Lanette Horta" es Lanette.
   CON UN FRENO: si la primera palabra es un articulo o algo igual de corto ("La Lanette" daria
   "La", que no dice nada), se coge tambien la siguiente. Por debajo de tres letras no hay nombre
   de empresa que valga. */
function nombreCorto(nombre) {
  var trozos = String(nombre || '').trim().split(/\s+/);
  if (!trozos[0]) return nombre;
  if (trozos[0].length < 3 && trozos[1]) return trozos[0] + ' ' + trozos[1];
  return trozos[0];
}

function trozoDeFicha(clase, texto) {
  var s = document.createElement('span');
  s.className = clase;
  s.textContent = texto;
  return s;
}
function iconoDeFicha(cual) {
  var hueco = document.createElement('span');
  hueco.className = 'fichaIcono';
  hueco.appendChild(dibujoSvg(cual));
  return hueco;
}
/* El SVG se monta con innerHTML a proposito y SOLO con dibujos de ICONOS, que son constantes
   escritas aqui arriba: no entra por aqui nada que venga del servidor. */
function dibujoSvg(cual) {
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONOS[cual] || '';
  return svg;
}

/* Entrar en una empresa: cambia la casa y vuelve al menu, que es lo que se mira despues.
   NO se vuelve a preguntar al servidor quien eres: eres el mismo, lo que cambia es donde estas. */
function entraEnLaEmpresa(e) {
  ESTOY_EN = e;
  var cara = conLaCaraDeLaPortada(e);
  caraDe(cara);
  $('casa').textContent = cara.nombre || '';
  ponSelloDentro(cara);
  /* La cabecera grande es de la portada: al volver al menu no debe reaparecer. */
  $('marca').hidden = true; $('sello').hidden = true; $('titulo').hidden = true;

  /* Y AL MENU, QUE ES LO QUE SE MIRA DESPUES. Se hacen las dos cosas a proposito: se borra el
     hash -para que una recarga no vuelva a la torre- y se llama a menu() a mano, porque si el
     hash YA estaba vacio, borrarlo no dispara `hashchange` y la pantalla se quedaba en la torre
     con el nombre de la empresa ya cambiado arriba: parecia que el toque no habia hecho nada.
     Llamar a menu() dos veces no molesta; no llamarlo deja la pantalla colgada. */
  location.hash = '';
  menu();
}

/* ----------------------------------------------------------------------------------- LOS ACCESOS

   Quien entra, a que empresa y con que papel. Esto vivia en accesos/index.html, con su propio
   login de Google y su propia copia de `pide`: una pantalla, una pagina y una entrada mas. Se
   trajo aqui el 11-12-2026 por lo mismo que la agenda, y ademas porque es LA pantalla que reparte
   accesos: cuanto menos codigo suelto haya alrededor de eso, mejor.

   LO QUE NO HACE, Y ES LO IMPORTANTE: no decide quien es el jefe ni escribe en la hoja. Pide el
   cambio y el servidor comprueba y escribe. Si lo decidiera aqui, cualquiera lo cambiaria desde
   el navegador en diez segundos. */
var ACCESOS = null;

function llenaAccesos() {
  pide('accesos_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir los accesos.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaAccesos(cuerpo, r);
  });
}

function pintaAccesos(cuerpo, est) {
  ACCESOS = est;
  cuerpo.textContent = '';                   // se vacia asi, no con innerHTML
  var empresas = est.empresas || [];
  var gente = est.gente || [];

  /* UNA TARJETA POR EMPRESA, y dentro su gente. Lo que Eric mira es quien entra, no el organigrama. */
  for (var i = 0; i < empresas.length; i++) {
    var e = empresas[i];
    var suyos = gente.filter(function (p) {
      return String(p.empresa).toLowerCase() === String(e.clave).toLowerCase();
    });
    cuerpo.appendChild(tarjetaEmpresa(e, suyos, est));
  }

  /* Y los que no tienen empresa puesta, que si no desaparecen de la pantalla sin que nadie lo note. */
  var huerfanos = gente.filter(function (p) {
    return !empresas.some(function (e) {
      return String(p.empresa).toLowerCase() === String(e.clave).toLowerCase();
    });
  });
  if (huerfanos.length) {
    cuerpo.appendChild(tarjetaEmpresa(
      { clave: '', nombre: 'Sin empresa puesta', color: '#6B5330' }, huerfanos, est));
  }
}

function tarjetaEmpresa(e, suyos, est) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta';

  var tit = document.createElement('p');
  tit.className = 'planta';
  var punto = document.createElement('span');
  punto.className = 'punto';
  punto.style.background = e.color || 'var(--marca)';
  tit.appendChild(punto);
  var nom = document.createElement('span');
  nom.textContent = e.nombre || e.clave || '(sin nombre)';
  tit.appendChild(nom);
  caja.appendChild(tit);

  if (!suyos.length) {
    var v = document.createElement('p');
    v.className = 'vacias';
    v.textContent = 'Nadie entra aqui todavia.';
    caja.appendChild(v);
    return caja;
  }

  for (var i = 0; i < suyos.length; i++) caja.appendChild(ficha(suyos[i], est));
  return caja;
}

/* ------------------------------------------------------- el enlace que se le manda a la persona

   LO QUE ERIC VE: un boton "Hacer enlace", y cuando ya hay uno, el enlace entero para copiarlo
   mas otro boton para anularlo.

   EL ENLACE SE ARMA AQUI Y NO EN EL SERVIDOR porque esta pagina es la unica que sabe en que
   direccion vive: la puerta de KTORCE y la de EYGHT son dos carpetas distintas del mismo sitio, y
   el servidor no sabe por cual ha entrado Eric. */

/* LAS PORTADAS QUE EXISTEN DE VERDAD (16-12-2026). La clave es la misma palabra que la carpeta
   (web/eyght/, web/ktorce/) y la misma que cada index.html se pone en `window.PUERTA_DE.clave`.
   OJO AL AÑADIR UNA: esto hay que tocarlo A LA VEZ que `PUERTA` en `Automatización/
   publicar_web.js`, porque si aqui figura una carpeta que alli no se publica, el enlace lleva a
   un 404 y la persona se queda fuera. Por eso la lista es corta y explicita y no se adivina. */
var PORTADAS = { eyght: true, ktorce: true };

/* EN QUE PUERTA TIENE QUE ENTRAR ESTA PERSONA (16-12-2026).
   LO QUE PASABA ANTES: el enlace se armaba con `location.pathname`, o sea CON LA PUERTA POR LA QUE
   MIRA ERIC, no con la de la persona. Como Eric trabaja desde la de EYGHT, un enlace para alguien
   de KTORCE llevaba igualmente a la portada de EYGHT. Lo vio Eric entrando el mismo en el portal
   con la ficha de un empleado de KTORCE: *"cuando tengo que entrar con el email sale el logo de
   eyght, y en teoria el enlace se lo he mandado de ktorce"*. Dentro ya se veia KTORCE (de eso se
   encarga el servidor), pero la primera pantalla mentia, y es la que cuenta.
   QUIEN DECIDIO ARREGLARLO: esto lo saque yo de una frase suya sobre OTRA cosa -el dominio
   propio-, *"que se vea ktorce los empleados de ktorce"*. Eric no pidio este arreglo con esas
   palabras y en el registro estaba como "sin decidir todavia"; queda dicho por si manana alguien
   lee esto como un encargo suyo. Se lo conte al entregarlo.
   LO QUE HACE AHORA: cambia la ultima carpeta de la direccion por la de la empresa de la persona.
   SI ESA EMPRESA NO TIENE PORTADA -las cinco plantas vacias, o alguien sin empresa puesta- se
   queda la de ahora, que es lo de antes: mejor la marca de al lado que un 404.
   LO QUE ESTO **NO** ARREGLA, Y NO SE ARREGLA SOLO: esto corre **cuando Eric crea el enlace**, no
   cuando alguien lo abre. Un enlace repartido antes del 16-12-2026 lleva dentro la puerta con la
   que se hizo y seguira llevando alli. Para esos no hay apaño desde aqui: hay que volver a
   hacerlos. Lo mismo vale el dia que una empresa estrene portada. */
function puertaDe(p) {
  var base = String(location.pathname || '/');
  var clave = String((p && p.empresa) || '').toLowerCase();
  if (!PORTADAS[clave]) return base;

  var trozos = base.split('/');
  var i = trozos.length - 1;
  /* la direccion puede acabar en barra (.../eyght/) o en archivo (.../eyght/index.html) */
  if (trozos[i] === '' || trozos[i].indexOf('.') >= 0) i--;
  if (i < 1) return base;                 /* estamos en la raiz: no hay carpeta que cambiar */
  if (!PORTADAS[trozos[i].toLowerCase()]) return base;  /* no estamos en una portada: no tocar */
  trozos[i] = clave;
  return trozos.join('/');
}

function elEnlace(p) {
  var caja = document.createElement('div');
  caja.className = 'campos';

  if (p.invitacion) {
    var url = location.origin + puertaDe(p) + '#entrar-' + p.invitacion;

    var cual = document.createElement('p');
    cual.className = 'bajo';
    /* textContent, nunca innerHTML: aunque el codigo lo hayamos hecho nosotros, lo que se pinta
       en esta pantalla sale de una hoja que escribe gente. */
    cual.textContent = url;
    cual.style.wordBreak = 'break-all';
    caja.appendChild(cual);

    var cuando = document.createElement('p');
    cuando.className = 'bajo';
    var d = new Date(p.invitaHasta);
    cuando.textContent = isFinite(d.getTime())
      ? 'Vale hasta el ' + d.getDate() + ' de ' + MESES[d.getMonth()] + '. Se gasta al usarlo.'
      : 'Se gasta al usarlo.';
    caja.appendChild(cuando);

    var copiar = document.createElement('button');
    copiar.className = 'boton';
    copiar.textContent = 'Copiar el enlace';
    copiar.onclick = function () {
      /* Puede fallar -el navegador lo niega si no hay permiso- y entonces no se miente: se
         selecciona el texto para que se pueda copiar a mano. */
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          copiar.textContent = 'Copiado';
        }, function () {
          copiar.textContent = 'Copialo de arriba';
        });
      } else {
        copiar.textContent = 'Copialo de arriba';
      }
    };
    caja.appendChild(copiar);

    var quitar = document.createElement('button');
    quitar.className = 'boton';
    quitar.textContent = 'Anularlo';
    quitar.onclick = function () {
      quitar.disabled = true;
      pide('invitar_anular', { fila: p.fila }, function (r) {
        if (r && r.ok) { llenaAccesos(); return; }
        quitar.disabled = false;
        quitar.textContent = (r && r.dilo) || 'No he podido';
      });
    };
    caja.appendChild(quitar);
    return caja;
  }

  var hacer = document.createElement('button');
  hacer.className = 'boton';
  hacer.textContent = 'Hacer enlace de entrada';
  hacer.onclick = function () {
    hacer.disabled = true;
    hacer.textContent = 'Un momento…';
    pide('invitar', { fila: p.fila }, function (r) {
      if (r && r.ok) { llenaAccesos(); return; }   // se repinta con lo que diga el servidor
      hacer.disabled = false;
      hacer.textContent = 'Hacer enlace de entrada';
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido hacer el enlace.';
      caja.appendChild(mal);
    });
  };
  caja.appendChild(hacer);

  var porque = document.createElement('p');
  porque.className = 'bajo';
  /* AQUI PONIA "entra con el correo que el quiera" Y ERA MENTIRA (15-12-2026, lo canto el
     supervisor). No depende de este enlace, depende de la pantalla de permisos de Google: si esta
     en "Interno" solo entran cuentas del dominio de la empresa, y con un Gmail personal el
     trabajador no pasa de la pantalla de Google. Eso no lo arregla el enlace y no lo puede
     arreglar: lo cambia Eric en su cuenta, y el estado de hoy se mira ahi, no aqui -ver
     `Automatización/pendiente_de_permisos/LEEME.md`-. Por eso este texto ya no promete nada
     sobre el correo, y el aviso de abajo dice que mirar en vez de en que estan los permisos. */
  porque.textContent = 'Se lo mandas y entra con su cuenta de Google: no hace falta saber el ' +
                       'correo antes.';
  caja.appendChild(porque);

  /* ESTE AVISO NO DICE EN QUE ESTAN LOS PERMISOS, DICE QUE MIRAR SI FALLA (15-12-2026). Lo
     primero que se escribio aqui fue "los permisos estan en Interno", y eso **caduca el dia que
     Eric los cambie**: un aviso que miente en la pantalla que reparte accesos es peor que no
     tener aviso. Asi que se cuenta el SINTOMA, que sigue siendo util antes y despues, y ademas
     es lo que Eric vera si pasa. */
  var ojo = document.createElement('p');
  ojo.className = 'aviso';
  ojo.textContent = 'Si se queda atascado en la pantalla de Google, no es el enlace: son los ' +
                    'permisos, que tienen que estar en "Externo" y publicados.';
  caja.appendChild(ojo);
  return caja;
}

function ficha(p, est) {
  var caja = document.createElement('div');
  caja.className = 'persona';

  var n = document.createElement('div');
  n.className = 'nombre';
  n.textContent = p.nombre || '(sin nombre)';
  caja.appendChild(n);

  if (p.puesto) {
    var pu = document.createElement('div');
    pu.className = 'puesto';
    pu.textContent = p.puesto;
    caja.appendChild(pu);
  }

  /* LO PRIMERO QUE SE LEE DE CADA PERSONA: si entra o no, y que le falta. Lo decide el servidor,
     no esta pagina, para que la respuesta sea la misma la mire quien la mire. */
  var est1 = document.createElement('p');
  if (p.entra) {
    est1.className = 'dentro-ok';
    /* El papel vacio NO cierra la puerta: el servidor da "empleado" por defecto. Decir aqui que no
       entra era mentira, y una mentira en la pantalla que reparte accesos se convierte en una
       decision equivocada. Lo cazo el supervisor el 9-12-2026. */
    est1.textContent = 'Puede entrar' +
      (p.rolPorDefecto ? ' (sin papel puesto: entra como empleado).' : ' como ' + p.rolDeVerdad + '.');
  } else {
    est1.className = 'fuera';
    /* "esperando" es el estado nuevo del 15-12-2026: no le falta el correo, le falta ABRIR el
       enlace. Decirle a Eric que falta el correo cuando el enlace ya esta mandado le haria
       mandarlo otra vez, y el segundo enlace invalida el primero. */
    est1.textContent = p.falta === 'esperando' ? 'Enlace mandado. Entrara con su correo, y queda apuntado solo.'
                     : p.falta === 'correo' ? 'Todavia no tiene acceso. Hazle un enlace.'
                     : p.falta === 'empresa' ? 'NO puede entrar: no tiene empresa puesta.'
                     : p.falta === 'empresa_rara' ? 'NO puede entrar: su empresa no esta en la lista de empresas.'
                     : 'NO puede entrar.';
    if (p.falta === 'esperando') est1.className = 'dentro-ok';
  }
  caja.appendChild(est1);

  /* EL ENLACE DE INVITACION. Solo tiene sentido en una plaza sin correo: a quien ya entro no se
     le invita, se le cambia el correo, que deja rastro. */
  if (!p.correo) caja.appendChild(elEnlace(p));

  var campos = document.createElement('div');
  campos.className = 'campos';
  campos.appendChild(campoTexto(p, 'correo', 'Correo de Google'));
  campos.appendChild(campoLista(p, 'empresa', 'Empresa',
    (est.empresas || []).map(function (e) { return { v: e.clave, t: e.nombre || e.clave }; })));
  campos.appendChild(campoLista(p, 'rol', 'Papel',
    (est.roles || []).map(function (r) { return { v: r, t: r }; })));
  caja.appendChild(campos);

  var dicho = document.createElement('p');
  dicho.className = 'dicho';
  caja.appendChild(dicho);
  p._dicho = dicho;

  return caja;
}

function campoTexto(p, campo, titulo) {
  var d = document.createElement('div');
  var l = document.createElement('label');
  l.textContent = titulo;
  var i = document.createElement('input');
  i.type = 'email';
  i.value = p[campo] || '';
  i.placeholder = 'sin poner';
  /* Al salir del campo, no a cada tecla: asi no se manda medio correo a la hoja. */
  i.onchange = function () { cambia(p, campo, i.value); };
  d.appendChild(l); d.appendChild(i);
  return d;
}

function campoLista(p, campo, titulo, opciones) {
  var d = document.createElement('div');
  var l = document.createElement('label');
  l.textContent = titulo;
  var s = document.createElement('select');
  var vacia = document.createElement('option');
  vacia.value = ''; vacia.textContent = '(sin poner)';
  s.appendChild(vacia);
  for (var i = 0; i < opciones.length; i++) {
    var o = document.createElement('option');
    o.value = opciones[i].v;
    o.textContent = opciones[i].t;          // viene de la hoja: textContent
    s.appendChild(o);
  }
  /* SI LO QUE TIENE AHORA NO ESTA EN LA LISTA (un papel de jefe, que no se da desde aqui), se
     añade igual y marcado. Sin esto el desplegable se pondria en "(sin poner)" sin que nadie lo
     tocara, y el primer clic en otra cosa le quitaria el papel sin querer. */
  var actual = p[campo] || '';
  if (actual && !opciones.some(function (o) { return o.v === actual; })) {
    var yo = document.createElement('option');
    yo.value = actual;
    yo.textContent = actual + ' · no se cambia desde aqui';
    s.appendChild(yo);
  }
  s.value = actual;
  s.onchange = function () { cambia(p, campo, s.value); };
  d.appendChild(l); d.appendChild(s);
  return d;
}

function cambia(p, campo, valor) {
  p._dicho.className = 'dicho';
  p._dicho.textContent = 'Guardando...';
  pide('accesos_cambiar', { fila: p.fila, campo: campo, valor: valor }, function (r) {
    if (!r || !r.ok) {
      p._dicho.className = 'dicho mal';
      p._dicho.textContent = (r && r.dilo) || 'No se ha podido cambiar.';
      return;
    }
    p._dicho.className = 'dicho bien';
    p._dicho.textContent = r.dilo || 'Cambiado.';
    /* Se repinta con lo que dice el servidor, no con lo que creemos haber cambiado: asi lo de la
       pantalla siempre es lo que hay en la hoja. */
    if (r.estado && r.estado.ok) {
      setTimeout(function () { pintaAccesos($('pantallaCuerpo'), r.estado); }, 600);
    }
  });
}

/* ============================================================================= ENTRAR Y ARRANCAR

   SE LE PREGUNTA AL SERVIDOR QUIEN ES, no se lee el token aqui. Un token se puede leer en el
   navegador sin comprobar nada, y entonces cualquiera se inventa uno y se pinta la pantalla del
   jefe. Quien decide es el servidor, que lo comprueba contra Google. */
/* ------------------------------------------------------------------------------------ LAS OBRAS

   Lo que hay en marcha y, sobre todo, DONDE FALTA ALGO. Los numeros los manda el servidor
   (obras.js) leyendo la pestaña "Resumen por obra", que escribe el agente de las 07:00. Aqui no
   se suma ni se recalcula nada: si la pagina hiciera sus propias cuentas, el dia que no cuadraran
   con la hoja nadie sabria cual de las dos tiene razon. */

/* Los euros, escritos como se leen aqui: 12.480 €, sin decimales. Los céntimos no ayudan a decidir
   nada en una pantalla de movil y alargan el numero justo donde no cabe. */
function euros(n) {
  var v = Math.round(Number(n) || 0);
  var s = String(Math.abs(v));
  var con = '';
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) con += '.';
    con += s.charAt(i);
  }
  return (v < 0 ? '-' : '') + con + ' €';
}

function llenaObras() {
  pide('obras_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir las obras.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaObras(cuerpo, r);
  });
}

function pintaObras(cuerpo, r) {
  cuerpo.textContent = '';
  var obras = r.obras || [];

  if (!obras.length) {
    var vacio = document.createElement('p');
    vacio.className = 'bajo';
    vacio.textContent = 'No hay ninguna obra en la hoja de seguimiento.';
    cuerpo.appendChild(vacio);
    return;
  }

  /* LO PRIMERO, CUANTAS PIDEN ATENCION. Es la unica cifra que cambia lo que haces al abrir la
     pantalla: si no hay ninguna, no hace falta leer la lista. */
  var pendientes = 0;
  for (var k = 0; k < obras.length; k++) {
    if (obras[k].alertas || obras[k].falta) pendientes++;
  }

  var cab = document.createElement('div');
  cab.className = pendientes ? 'siguiente' : 'tarjeta';
  var cuando = document.createElement('p');
  cuando.className = 'siguienteCuando';
  cuando.textContent = obras.length === 1 ? '1 obra' : obras.length + ' obras';
  cab.appendChild(cuando);
  var que = document.createElement('p');
  que.className = 'siguienteQue';
  que.textContent = pendientes
    ? (pendientes === 1 ? '1 pide atención' : pendientes + ' piden atención')
    : 'Nada pendiente';
  cab.appendChild(que);
  /* ESTAS CIFRAS SON PEDIDOS, NO EUROS. Lo estuvieron diciendo mal desde que se hizo la pantalla
     (13-12-2026): la hoja "Resumen por obra" cuenta PEDIDOS -su cabecera dice Pedidos, Con
     albaran, Facturados, Cuadrados-, y aqui se pintaban con el signo del euro. O sea que donde
     Castella 26 tiene 10 pedidos sin albaran, la pantalla decia "10 €". Se vio al traspasar el
     panel, que lo tenia bien desde el principio: alli eran barras de 3/8, no dinero.
     NO SE ENSEÑA DINERO EN ESTA PANTALLA porque la hoja no lo trae. Si algun dia hace falta,
     hay que sacarlo de otro sitio, no renombrar esto. */
  if (r.total) {
    var tot = document.createElement('p');
    tot.className = 'suDia';
    tot.textContent = (r.total.pedido === 1 ? '1 pedido' : r.total.pedido + ' pedidos') +
                      ' · ' + (r.total.factura === 1 ? '1 facturado'
                                                     : r.total.factura + ' facturados');
    cab.appendChild(tot);
  }
  cuerpo.appendChild(cab);

  /* EL RESUMEN DEL PANEL, TRAIDO TAL CUAL (Eric, 13-12-2026: "todo lo que ya hay creado en el
     panel, no lo repitas, copialo y pegalo"). Son las mismas cuentas que hacia el panel en su
     fila de cifras, con los datos que YA llegaban a esta pantalla: no hizo falta tocar nada del
     lado de Google. Lo que el panel tenia y aqui no se puede calcular -las propuestas de pedido
     por decidir- no se inventa: no esta. */
  var sum = function (k) {
    var t = 0;
    for (var s = 0; s < obras.length; s++) t += (obras[s][k] || 0);
    return t;
  };
  var resumen = document.createElement('div');
  resumen.className = 'tarjeta cifras cifrasResumen';
  resumen.appendChild(unaCifra('Con albarán', sum('albaran') + ' de ' + sum('pedido')));
  resumen.appendChild(unaCifra('Cuadrados', String(sum('cuadre'))));
  resumen.appendChild(unaCifra('Sin albarán', String(sum('sinAlbaran'))));
  resumen.appendChild(unaCifra('Avisos', String(sum('alertas'))));
  cuerpo.appendChild(resumen);

  for (var i = 0; i < obras.length; i++) cuerpo.appendChild(tarjetaObra(obras[i]));
}

function tarjetaObra(o) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta obra' + (o.alertas ? ' obraAvisa' : '');

  var tit = document.createElement('p');
  tit.className = 'obraNombre';
  tit.textContent = o.obra;                  // lo escribe una persona en la hoja: textContent
  caja.appendChild(tit);

  if (o.estado) {
    var est = document.createElement('p');
    est.className = 'obraEstado';
    est.textContent = o.estado;
    caja.appendChild(est);
  }

  /* LO QUE FALTA VA ANTES QUE LOS NUMEROS. Es la frase por la que se abre esta pantalla; si va
     debajo de cuatro cifras, hay que buscarla. */
  if (o.falta) {
    var f = document.createElement('p');
    f.className = 'obraFalta';
    f.textContent = o.falta;
    caja.appendChild(f);
  }

  /* PEDIDOS Y FACTURADOS SON CUENTAS, NO EUROS: ver la nota de pintaObras. */
  var cifras = document.createElement('div');
  cifras.className = 'cifras';
  cifras.appendChild(unaCifra('Pedidos', String(o.pedido)));
  cifras.appendChild(unaCifra('Facturados', o.factura + ' de ' + o.pedido));
  caja.appendChild(cifras);

  /* Los tres huecos del circuito: pedido sin albaran, albaran sin factura, factura sin cuadrar.
     Solo se enseña el que tiene algo; enseñar "0 sin albaran" es ruido en cada obra sana. */
  var huecos = [];
  if (o.sinAlbaran)    huecos.push(o.sinAlbaran + ' sin albarán');
  if (o.albSinFactura) huecos.push(o.albSinFactura + ' sin factura');
  if (o.facSinCuadre)  huecos.push(o.facSinCuadre + ' sin cuadrar');
  if (huecos.length) {
    var h = document.createElement('p');
    h.className = 'obraHuecos';
    h.textContent = huecos.join(' · ');
    caja.appendChild(h);
  }

  return caja;
}

function unaCifra(titulo, valor) {
  var d = document.createElement('div');
  var t = document.createElement('span');
  t.className = 'cifraQue';
  t.textContent = titulo;
  var v = document.createElement('span');
  v.className = 'cifraCuanto';
  v.textContent = valor;
  d.appendChild(t);
  d.appendChild(v);
  return d;
}

/* --------------------------------------------------------------------------------- LAS FACTURAS

   Lo que falta por cobrar y lo que falta por pagar. Los importes los manda el servidor
   (facturas.js) leyendo las pestañas EMITIDAS y RECIBIDAS; aqui no se suma nada. */

/* Una fecha corta para una lista de facturas: "13 ene". El año solo se escribe si no es el de
   este año, que es cuando de verdad cambia lo que entiendes al leerlo. */
function diaCorto(iso) {
  if (!iso) return '';
  var p = String(iso).split('-');
  if (p.length < 3) return '';
  var corto = ['ene', 'feb', 'mar', 'abr', 'may', 'jun',
               'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][Number(p[1]) - 1] || '';
  var texto = Number(p[2]) + ' ' + corto;
  var esteAño = new Date().getFullYear();
  if (Number(p[0]) !== esteAño) texto += ' ' + p[0];
  return texto;
}

function llenaFacturas() {
  pide('facturas_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir las facturas.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaFacturas(cuerpo, r);
  });
}

function pintaFacturas(cuerpo, r) {
  cuerpo.textContent = '';
  var t = r.total || { cobrar: 0, pagar: 0, vencidas: 0 };

  /* LAS DOS CIFRAS, ARRIBA Y JUNTAS. Lo que entra y lo que sale se miran a la vez o no se
     entiende ninguna de las dos. */
  var cab = document.createElement('div');
  cab.className = t.vencidas ? 'siguiente' : 'tarjeta';
  var tit = document.createElement('p');
  tit.className = 'siguienteCuando';
  tit.textContent = t.vencidas
    ? (t.vencidas === 1 ? '1 factura vencida' : t.vencidas + ' facturas vencidas')
    : 'Al día';
  cab.appendChild(tit);
  var cifras = document.createElement('div');
  cifras.className = 'cifras';
  cifras.appendChild(unaCifra('Te deben', euros(t.cobrar)));
  cifras.appendChild(unaCifra('Debes', euros(t.pagar)));
  cab.appendChild(cifras);
  cuerpo.appendChild(cab);

  cuerpo.appendChild(tituloDe('Te deben', t.cuantasCobrar));
  if (!(r.cobrar || []).length) cuerpo.appendChild(nadaQue('Nadie te debe nada.'));
  for (var i = 0; i < (r.cobrar || []).length; i++) {
    cuerpo.appendChild(filaFactura(r.cobrar[i], false));
  }

  cuerpo.appendChild(tituloDe('Debes', t.cuantasPagar));
  if (!(r.pagar || []).length) cuerpo.appendChild(nadaQue('No debes nada.'));
  for (var j = 0; j < (r.pagar || []).length; j++) {
    cuerpo.appendChild(filaFactura(r.pagar[j], true));
  }
}

function tituloDe(texto, cuantas) {
  var p = document.createElement('p');
  p.className = 'seccion';
  p.textContent = cuantas ? texto + ' · ' + cuantas : texto;
  return p;
}

function nadaQue(texto) {
  var p = document.createElement('p');
  p.className = 'bajo';
  p.textContent = texto;
  return p;
}

function filaFactura(f, esPago) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta factura' + (f.vencida ? ' obraAvisa' : '');

  var quien = document.createElement('p');
  quien.className = 'obraNombre';
  quien.textContent = f.quien || '(sin nombre)';
  caja.appendChild(quien);

  var de = document.createElement('p');
  de.className = 'obraEstado';
  /* La factura y su fecha en una linea: es lo que se busca cuando se llama para reclamar. */
  var trozos = [];
  if (f.num) trozos.push('nº ' + f.num);
  if (f.fecha) trozos.push(diaCorto(f.fecha));
  if (!esPago && f.donde) trozos.push(f.donde);
  if (esPago && f.deQue) trozos.push(f.deQue);
  de.textContent = trozos.join(' · ');
  caja.appendChild(de);

  if (esPago && f.vence) {
    var v = document.createElement('p');
    v.className = f.vencida ? 'obraFalta' : 'obraHuecos';
    v.textContent = (f.vencida ? 'Venció el ' : 'Vence el ') + diaCorto(f.vence);
    caja.appendChild(v);
  }

  var cif = document.createElement('div');
  cif.className = 'cifras';
  cif.appendChild(unaCifra(esPago ? 'Falta pagar' : 'Falta cobrar', euros(f.falta)));
  /* El total solo se enseña si NO es igual a lo que falta: repetir la misma cifra dos veces
     obliga a compararlas para descubrir que son la misma. */
  if (f.total && Math.round(f.total) !== Math.round(f.falta)) {
    cif.appendChild(unaCifra('De', euros(f.total)));
  }
  caja.appendChild(cif);

  return caja;
}

/* ----------------------------------------------------------------------------------- LAS TAREAS

   La MISMA lista que Eric le dicta a Jarvis por voz, no otra. El orden lo decide el servidor
   (tareas.js) con el mismo criterio que el chat, para que se lea igual se pregunte por donde se
   pregunte. */
function llenaTareas() {
  pide('tareas_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir las tareas.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaTareas(cuerpo, r);
  });
}

/* ------------------------------------------------------------------- PERSONAL, HOY (15-12-2026)

   Una linea por persona con lo de hoy. Lo eligio Eric entre tres opciones.

   LO QUE MAS CUIDADO LLEVA AQUI ES LO QUE **NO** DICE. Si alguien no tiene fichaje, la pantalla
   pone "sin fichar", nunca "no ha venido": lo segundo es una conclusion, y una conclusion sobre
   si alguien ha ido a trabajar no se saca de una casilla vacia. Puede estar en una obra sin
   cobertura o habersele olvidado. Lo mismo con el parte: "sin parte hoy" no es "no hace nada". */
function llenaPersonal(donde) {
  pide('personal', {}, function (r) {
    var cuerpo = donde || $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir el personal.';
      cuerpo.appendChild(mal);
      return;
    }

    var lista = r.gente || [];
    var t = r.total || { cuantos: 0, dentro: 0, de_vacaciones: 0 };

    if (!lista.length) {
      cuerpo.appendChild(nadaQue('No hay nadie dado de alta en esta empresa.'));
      return;
    }

    var resumen = document.createElement('p');
    resumen.className = 'bajo';
    resumen.textContent = gentePuesta(t.dentro) + ' de ' + personasDichas(t.cuantos) +
      (t.de_vacaciones ? ', y ' + deVacacionesDicho(t.de_vacaciones) : '') + '.';
    cuerpo.appendChild(resumen);

    for (var i = 0; i < lista.length; i++) {
      cuerpo.appendChild(filaPersona(lista[i]));
    }
  });
}

function filaPersona(p) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta';

  var nombre = document.createElement('p');
  nombre.className = 'que';
  nombre.textContent = p.nombre || p.clave;
  caja.appendChild(nombre);

  if (p.puesto) {
    var puesto = document.createElement('p');
    puesto.className = 'bajo';
    puesto.textContent = p.puesto;
    caja.appendChild(puesto);
  }

  var estado = document.createElement('p');
  estado.className = 'bajo';
  if (p.deVacaciones) {
    estado.textContent = p.vacacionesHasta
      ? 'De vacaciones hasta el ' + p.vacacionesHasta
      : 'De vacaciones';
  } else if (p.dentro) {
    estado.textContent = 'Dentro desde las ' + p.entrada;
  } else if (p.haFichado) {
    estado.textContent = 'Entro a las ' + p.entrada + ' y salio a las ' + p.salida;
  } else {
    /* "Sin fichar", NO "no ha venido": lo segundo no consta en ninguna parte. */
    estado.textContent = 'Sin fichar hoy';
  }
  caja.appendChild(estado);

  var trabajo = document.createElement('p');
  trabajo.className = 'bajo';
  trabajo.textContent = p.tareas
    ? 'Parte: ' + p.tareasHechas + ' de ' + p.tareas
    : 'Sin parte hoy';
  caja.appendChild(trabajo);

  /* Esto no es un fallo ni un dato que falte, pero si no se dice, el jefe se pregunta por que uno
     no ficha nunca. NO PIDE EL CORREO, A PROPOSITO (15-12-2026, Eric): *"no les pedire los
     correos, ellos entraran con el suyo cuando les de el enlace de acceso cuando todo este
     listo"*. Mientras tanto la columna esta vacia para todos, asi que este aviso sale en todas
     las lineas: decir "no tiene correo puesto" seria pedirle el dato una vez por persona. */
  if (!p.puedeEntrar) {
    var sinCorreo = document.createElement('p');
    sinCorreo.className = 'aviso';
    sinCorreo.textContent = 'Todavia no tiene acceso al portal, asi que no ficha desde el movil.';
    caja.appendChild(sinCorreo);
  }

  return caja;
}

function gentePuesta(n) { return (n === 1 ? 'Hay 1 dentro' : 'Hay ' + n + ' dentro'); }
function personasDichas(n) { return (n === 1 ? '1 persona' : n + ' personas'); }
function deVacacionesDicho(n) { return (n === 1 ? '1 de vacaciones' : n + ' de vacaciones'); }

/* ---------------------------------------------------------------- EL PARTE DEL DIA (15-12-2026)

   La unica pantalla de este portal que ESCRIBE en la hoja: marcar una tarea como hecha. Por eso
   tiene dos cuidados que las demas no necesitan.

   EL BOTON SE APAGA MIENTRAS SE MANDA. En una obra, con guantes y mala cobertura, lo normal es
   pulsar dos veces porque no pasa nada. Sin apagarlo salen dos peticiones y la segunda contesta
   sobre un parte que ya cambio.

   Y SE REPINTA CON LO QUE CONTESTA EL SERVIDOR, no con lo que creia el movil. El servidor manda
   el parte entero recien leido; si se pintara a ojo, dos personas marcando a la vez verian cada
   una un parte distinto del que hay de verdad en la hoja. */
function llenaParte(donde) {
  pide('mi_parte', {}, function (r) {
    var cuerpo = donde || $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir tu parte de hoy.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaParte(cuerpo, r);
  });
}

function pintaParte(cuerpo, r) {
  cuerpo.textContent = '';
  var lista = r.tareas || [];
  var t = r.total || { cuantas: 0, hechas: 0, quedan: 0 };

  if (!lista.length) {
    cuerpo.appendChild(nadaQue('Hoy no tienes nada apuntado en el parte.'));
    return;
  }

  var resumen = document.createElement('p');
  resumen.className = 'bajo';
  resumen.textContent = t.quedan === 0
    ? 'Todo hecho: ' + cosasDichas(t.cuantas) + '.'
    : queda(t.quedan) + ' de ' + cosasDichas(t.cuantas) + '.';
  cuerpo.appendChild(resumen);

  for (var i = 0; i < lista.length; i++) {
    cuerpo.appendChild(filaParte(lista[i], cuerpo));
  }
}

function filaParte(tarea, cuerpo) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta' + (tarea.hecho ? ' hecha' : '');

  var que = document.createElement('p');
  que.className = 'que';                         // la clase que ya existe, no una inventada
  que.textContent = tarea.que;
  caja.appendChild(que);

  /* La obra solo si la hay: una linea vacia con el rotulo puesto parece un dato que falta. */
  if (tarea.obra) {
    var donde = document.createElement('p');
    donde.className = 'bajo';
    donde.textContent = tarea.obra;
    caja.appendChild(donde);
  }

  /* "Para todos" se dice, porque cambia como se lee la tarea: no es que te la hayan puesto a ti,
     es que es del equipo, y si la marca otro tambien queda marcada. */
  if (tarea.deTodos) {
    var dequien = document.createElement('p');
    dequien.className = 'bajo';
    dequien.textContent = 'Para todos';
    caja.appendChild(dequien);
  }

  if (tarea.hecho) {
    var ya = document.createElement('p');
    ya.className = 'bajo';
    ya.textContent = 'Hecho';
    caja.appendChild(ya);
    /* EL CUADRO DE CONTARLO VA TAMBIEN AQUI, Y SOBRE TODO AQUI (16-12-2026). Antes esta funcion
       hacia `return` en cuanto la tarea estaba hecha, y tenia sentido: ya no habia nada que
       pulsar. Pero lo que Eric quiere contado se cuenta JUSTO AL ACABAR -*"ya he montado
       hospitalet, pero han faltado 2 tableros de 60x60"*-, o sea cuando la tarea ya esta hecha.
       Si el cuadro desapareciera al marcarla, el sitio para decirlo se cerraria en el momento en
       que hay algo que decir. */
    caja.appendChild(cuadroDeNota(tarea, cuerpo));
    return caja;
  }

  var boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'boton';
  boton.textContent = 'Darla por hecha';
  boton.addEventListener('click', function () {
    if (boton.disabled) return;
    boton.disabled = true;                       // el doble toque de la obra
    boton.textContent = 'Un momento...';
    pide('parte_hecho', { fila: tarea.fila }, function (r) {
      if (!r || !r.ok) {
        boton.disabled = false;
        boton.textContent = 'Darla por hecha';
        var mal = document.createElement('p');
        mal.className = 'aviso';
        mal.textContent = (r && r.dilo) || 'No he podido marcarla. Vuelve a probar.';
        caja.appendChild(mal);
        return;
      }
      pintaParte(cuerpo, r);                     // lo que dice la hoja, no lo que creia el movil
    });
  });
  caja.appendChild(boton);
  caja.appendChild(cuadroDeNota(tarea, cuerpo));
  return caja;
}

/* CONTAR COMO FUE (16-12-2026). La segunda cosa que escribe este portal en la hoja, despues de
   marcar hecho, y la pidio Eric con estas palabras: *"mi trabajo de hoy deberia ser solo para
   marcar lo que esta hecho, lo que falta, comentarios sobre los trabajos realizados"*, y luego el
   ejemplo, que es el que manda: *"cuando paren le escriben o le hablan diciendo, ya he montado
   hospitalet, pero han faltado 2 tableros de 60x60, o lo que sea de ejemplo, y que Jarvis lo deje
   anotado"*.

   POR QUE EL BOTON EMPIEZA APAGADO Y SOLO SE ENCIENDE AL ESCRIBIR: un boton "Guardar" encendido
   al lado de un cuadro vacio se pulsa sin querer, y en una obra eso borraria la nota que ya
   habia. Apagado mientras el texto es el mismo que ya esta en la hoja, no hay nada que puedas
   romper pulsando.

   Y POR QUE SE PUEDE DEJAR EN BLANCO: asi es como se quita una nota escrita por equivocacion. El
   servidor lo entiende como quitarla, no como un error -esta dicho en `parte.js`-.

   LO QUE ESTO NO ES: no es hablarle a Jarvis. Eric quiere que acabe siendolo -contarselo de viva
   voz al parar y que el lo apunte-, pero eso es otra pieza y no esta hecha. Esto es el cuadro
   donde cae lo que se cuente, exista ya la voz o no. */
function cuadroDeNota(tarea, cuerpo) {
  var zona = document.createElement('div');
  zona.className = 'notaParte';

  /* EN UNA TAREA DE TODOS SE VE LO QUE HA DICHO CADA UNO (16-12-2026). La celda de la nota es
     compartida, asi que lo escrito por los demas se enseña ENTERO y de solo lectura, encima de
     tu cuadro. Dos razones: enterarte de que tu compañero ya dijo que faltaban tableros te evita
     repetirlo, y ver que lo suyo sigue ahi es lo que te dice que al guardar no lo has borrado.
     `tarea.nota` es la celda entera; `tarea.miNota`, solo tu trozo. */
  if (tarea.deTodos && tarea.nota) {
    var deOtros = document.createElement('p');
    deOtros.className = 'bajo';
    deOtros.textContent = tarea.nota;
    zona.appendChild(deOtros);
  }

  var rotulo = document.createElement('p');
  rotulo.className = 'bajo';
  rotulo.textContent = tarea.deTodos ? 'Lo tuyo' : 'Como ha ido';
  zona.appendChild(rotulo);

  var texto = document.createElement('textarea');
  texto.className = 'notaTexto';
  texto.rows = 2;
  texto.maxLength = 500;                         // lo mismo que corta el servidor
  texto.placeholder = 'Lo que falto, lo que paso, lo que haga falta decir.';
  /* `miNota` y no `nota`: en una tarea de todos, lo que se te deja cambiar es lo tuyo. Si aqui
     cayera la celda entera, al guardar se escribiria otra vez con tu nombre delante lo que
     escribio tu compañero. El `||` cubre al servidor viejo, que todavia no manda `miNota`. */
  texto.value = (tarea.miNota != null ? tarea.miNota : tarea.nota) || '';
  zona.appendChild(texto);

  var guarda = document.createElement('button');
  guarda.type = 'button';
  guarda.className = 'boton';
  guarda.textContent = 'Guardar';
  guarda.disabled = true;
  zona.appendChild(guarda);

  var comoEstaba = texto.value;
  texto.addEventListener('input', function () {
    guarda.disabled = (texto.value === comoEstaba);
  });

  guarda.addEventListener('click', function () {
    if (guarda.disabled) return;
    guarda.disabled = true;                      // el doble toque de la obra, igual que al marcar
    guarda.textContent = 'Un momento...';
    pide('parte_nota', { fila: tarea.fila, texto: texto.value }, function (r) {
      if (!r || !r.ok) {
        guarda.disabled = false;
        guarda.textContent = 'Guardar';
        var mal = document.createElement('p');
        mal.className = 'aviso';
        mal.textContent = (r && r.dilo) || 'No he podido apuntarlo. Vuelve a probar.';
        zona.appendChild(mal);
        return;
      }
      pintaParte(cuerpo, r);                     // lo que dice la hoja, no lo que creia el movil
    });
  });

  return zona;
}

/* Que se lea como se habla: "queda 1" y no "quedan 1". */
function queda(n) { return (n === 1 ? 'Queda 1' : 'Quedan ' + n); }
function cosasDichas(n) { return (n === 1 ? '1 cosa' : n + ' cosas'); }

/* LAS VACACIONES. Un solo pintor para las dos pantallas: `que` dice a quien se le piden.
 *
 * EL 18-12-2026 ESTAS DOS PANTALLAS DEJARON DE SER SOLO DE MIRAR. Antes aqui ponia que no se
 * podia decir cuantos dias quedaban porque no estaba en ninguna parte; ahora hay columna en la
 * hoja ("Dias de vacaciones al año", la pone Eric) y hay circuito entero:
 *   · EN "MIS VACACIONES": un boton para pedir y, en lo que todavia no te han contestado, otro
 *     para retirarlo.
 *   · EN "VACACIONES" (la del jefe): sobre cada peticion que espera, dos botones -aprobar o
 *     denegar-. Se llamaba "Vacaciones de todos" hasta el 26-12-2026.
 * `faltan_dias_al_ano` sigue viniendo del servidor, pero ahora quiere decir otra cosa: que a ESA
 * ficha le falta el numero, no que el programa no sepa restar.
 */
function llenaVacaciones(que, donde) {
  pide(que, {}, function (r) {
    var cuerpo = donde || $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir las vacaciones.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaVacaciones(cuerpo, r, que === 'vacaciones_todas');
  });
}

/* EL INTERRUPTOR DE LOS AVISOS AL MOVIL (20-12-2026, `avisos.js`).
 *
 * ESTA AQUI Y NO EN LA PORTADA por una razon: es un permiso del navegador, y un permiso se pide
 * en el sitio donde ya estas haciendo la cosa, no nada mas entrar. Aqui es donde el jefe mira las
 * vacaciones que esperan respuesta, asi que aqui es donde tiene sentido "avisame sin entrar".
 *
 * NO SE PINTA SI NO HAY NADA QUE PINTAR: si el navegador no sabe de avisos (el iPhone sin la app
 * en la pantalla de inicio, un ordenador viejo), no se enseña un boton que no va a funcionar.
 * Tampoco si `avisos.js` no se ha cargado: la pantalla tiene que seguir yendo igual sin el.
 */
function cuadroDeAvisos() {
  if (typeof avSePuede !== 'function' || !avSePuede()) return null;

  var caja = document.createElement('div');
  caja.className = 'tarjeta';
  var que = document.createElement('p');
  que.className = 'siguienteQue';
  caja.appendChild(que);

  var boton = document.createElement('button');
  boton.className = 'boton';
  caja.appendChild(boton);

  function pinta(puestos) {
    que.textContent = puestos
      ? 'Este movil te avisa cuando alguien pide vacaciones.'
      : 'Puedo avisarte en este movil cuando alguien pida vacaciones, sin que tengas que entrar.';
    boton.textContent = puestos ? 'Quitar los avisos de aqui' : 'Avisarme en este movil';
    boton.disabled = false;
    boton.onclick = function () {
      boton.disabled = true;
      boton.textContent = 'Un momento...';
      var acaba = function (ok, dilo) {
        que.textContent = dilo || '';
        /* Se vuelve a MIRAR como ha quedado en vez de darlo por hecho: el permiso lo da el
           navegador, no nosotros, y puede acabar en un sitio distinto del que pedimos. */
        if (typeof avYaEstan === 'function') avYaEstan(function (ahora) {
          boton.textContent = ahora ? 'Quitar los avisos de aqui' : 'Avisarme en este movil';
          boton.disabled = false;
        });
      };
      if (puestos) { avQuitalos(acaba); } else { avPonlos(acaba); }
    };
  }

  /* Arranca apagado y se enciende cuando el navegador contesta: preguntar si ya hay suscripcion
     es asincrono, y un boton que parpadea de "poner" a "quitar" se lee fatal. */
  boton.textContent = 'Avisos...';
  boton.disabled = true;
  que.textContent = 'Mirando si este movil ya te avisa...';
  if (typeof avYaEstan === 'function') avYaEstan(pinta); else pinta(false);
  return caja;
}

function pintaVacaciones(cuerpo, r, deTodos) {
  cuerpo.textContent = '';
  var lista = r.vacaciones || [];
  var t = r.total || { cuantas: 0, pedidos: 0, aprobados: 0 };

  /* LA CUENTA PRIMERO, que es lo que se viene a mirar: "cuantos me quedan". Va antes incluso que
     el "no hay nada apuntado", porque con cero vacaciones pedidas la respuesta sigue siendo un
     numero que interesa: los tienes todos. */
  if (!deTodos && r.cuenta) cuerpo.appendChild(cuentaDeVacaciones(r.cuenta));

  /* El interruptor de los avisos, SOLO en la pantalla del jefe y antes del "no hay nada": si no
     hay nada apuntado es justamente cuando interesa que te avisen del primero que llegue. */
  if (deTodos) {
    var avisos = cuadroDeAvisos();
    if (avisos) cuerpo.appendChild(avisos);
  }

  if (!lista.length) {
    cuerpo.appendChild(nadaQue(deTodos
      ? 'Todavia no hay vacaciones apuntadas en la hoja.'
      : 'Todavia no tienes vacaciones apuntadas.'));
    if (!deTodos) cuerpo.appendChild(cuadroDePedir(cuerpo));
    if (r.faltan_dias_al_ano) cuerpo.appendChild(avisoDiasAlAno());
    return;
  }

  var cab = document.createElement('div');
  cab.className = 'tarjeta';
  var cuantos = document.createElement('p');
  cuantos.className = 'siguienteCuando';
  cuantos.textContent = diasDicho(t.aprobados) + ' aprobados';
  cab.appendChild(cuantos);
  /* Los pedidos solo se nombran si hay alguno SIN aprobar: si todo esta aprobado, repetir la
     misma cifra dos veces hace dudar de si son dos cosas distintas. */
  if (t.pedidos > t.aprobados) {
    var pend = document.createElement('p');
    pend.className = 'siguienteQue';
    pend.textContent = diasDicho(Math.round((t.pedidos - t.aprobados) * 100) / 100) +
                       ' esperando respuesta';
    cab.appendChild(pend);
  }
  cuerpo.appendChild(cab);

  for (var i = 0; i < lista.length; i++) {
    cuerpo.appendChild(filaVacaciones(lista[i], deTodos, cuerpo, r));
  }
  if (!deTodos) cuerpo.appendChild(cuadroDePedir(cuerpo));
  if (r.faltan_dias_al_ano) cuerpo.appendChild(avisoDiasAlAno());
}

/* LOS DIAS QUE QUEDAN, en grande y con las tres cifras separadas: lo que tienes al año, lo
 * gastado y lo que espera respuesta. Las tres o ninguna, porque "te quedan 17" a secas con tres
 * dias esperando contestacion es media verdad, y la media que mas rabia da.
 */
function cuentaDeVacaciones(c) {
  var caja = document.createElement('div');
  caja.className = 'siguiente';

  var grande = document.createElement('p');
  grande.className = 'siguienteCuando';
  if (c.quedan === null || c.quedan === undefined) {
    grande.textContent = diasDicho(c.gastados) + ' cogidos en ' + c.ano;
  } else {
    grande.textContent = 'Te quedan ' + diasDicho(c.quedan);
  }
  caja.appendChild(grande);

  var detalle = document.createElement('p');
  detalle.className = 'siguienteQue';
  var trozos = [];
  if (c.alAno !== null && c.alAno !== undefined) trozos.push(diasDicho(c.alAno) + ' al año');
  trozos.push(diasDicho(c.gastados) + ' aprobados');
  if (c.esperando) trozos.push(diasDicho(c.esperando) + ' esperando respuesta');
  detalle.textContent = 'En ' + c.ano + ': ' + trozos.join(' · ');
  caja.appendChild(detalle);

  /* Pedir no es tener, y se dice con todas las letras cuando hay algo esperando: si no, alguien
     cuenta los dias que pidio como si ya fueran suyos y se va de viaje. */
  if (c.esperando) {
    var ojo = document.createElement('p');
    ojo.className = 'obraFalta';
    ojo.textContent = 'Lo que espera respuesta todavia no esta concedido.';
    caja.appendChild(ojo);
  }
  return caja;
}

function filaVacaciones(v, deTodos, cuerpo, r) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta' + (v.pasada ? '' : (v.aprobada ? '' : ' obraAvisa'));

  var arriba = document.createElement('p');
  arriba.className = 'obraNombre';
  arriba.textContent = deTodos ? (v.nombre || v.clave) : (v.desde ? ('Del ' + v.desde) : 'Sin fechas');
  caja.appendChild(arriba);

  var cuando = document.createElement('p');
  cuando.className = 'obraEstado';
  var trozos = [];
  if (deTodos && v.desde) trozos.push('Del ' + v.desde + (v.hasta ? ' al ' + v.hasta : ''));
  if (!deTodos && v.hasta) trozos.push('al ' + v.hasta);
  if (v.dias) trozos.push(diasDicho(v.dias));
  cuando.textContent = trozos.join(' · ');
  if (trozos.length) caja.appendChild(cuando);

  /* El estado se enseña CON LA PALABRA QUE PUSO ERIC, no traducida: si el pone "a medias" y la
     pantalla dice "pendiente", son dos verdades distintas sobre la misma fila. */
  var est = document.createElement('p');
  est.className = v.aprobada ? 'obraHuecos' : 'obraFalta';
  est.textContent = v.estado || 'Sin responder';
  caja.appendChild(est);

  if (v.nota) {
    var n = document.createElement('p');
    n.className = 'obraHuecos';
    n.textContent = v.nota;
    caja.appendChild(n);
  }

  /* QUIEN CONTESTO Y CUANDO. Solo si hay algo que decir: en una peticion recien hecha estas dos
     columnas estan vacias y una linea en blanco con un punto medio queda de pena. */
  if (v.respondepor || v.respondeel) {
    var firma = document.createElement('p');
    firma.className = 'obraHuecos';
    firma.textContent = [v.respondepor, v.respondeel].filter(Boolean).join(' · ');
    caja.appendChild(firma);
  }

  /* LOS BOTONES, solo sobre lo que todavia espera respuesta. Sobre lo ya contestado no hay boton
     ninguno: cambiar algo concedido es una conversacion, no un toque en el movil. */
  if (v.pendiente && v.fila) {
    if (deTodos) caja.appendChild(botonesDeResponder(v, cuerpo));
    else caja.appendChild(botonDeRetirar(v, cuerpo));
  }
  return caja;
}

/* ------------------------------------------------------------------ pedir (el empleado)
 *
 * DOS FECHAS Y UNA NOTA, y el boton APAGADO hasta que las dos fechas estan puestas. Es la misma
 * regla que el cuadro de contar como fue el dia: un boton encendido al lado de un cuadro vacio se
 * pulsa sin querer, y aqui un toque sin querer manda a Eric una peticion que nadie ha hecho.
 *
 * SE PINTA SIEMPRE AL FINAL, debajo de lo que ya hay pedido. Arriba estorbaria: lo primero que se
 * mira es cuantos quedan y que paso con lo ultimo.
 */
function cuadroDePedir(cuerpo) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta';

  var tit = document.createElement('p');
  tit.className = 'obraNombre';
  tit.textContent = 'Pedir vacaciones';
  caja.appendChild(tit);

  /* LAS CLASES SON LAS QUE YA EXISTEN EN `puerta.css`, no inventadas: `.campos` ya da estilo a
     los `label` y a los `input` que lleva dentro, y `.notaTexto` es la del cuadro de contar como
     fue el dia. Inventarse nombres de clase aqui es como se acaba con una pantalla sin estilo en
     el movil de alguien. */
  var campos = document.createElement('div');
  campos.className = 'campos';

  var desde = document.createElement('input');
  desde.type = 'date';
  var hasta = document.createElement('input');
  hasta.type = 'date';

  campos.appendChild(etiquetaDe('Primer dia', desde));
  campos.appendChild(etiquetaDe('Ultimo dia', hasta));
  caja.appendChild(campos);

  var nota = document.createElement('textarea');
  nota.className = 'notaTexto';
  nota.rows = 2;
  nota.maxLength = 300;                          // lo mismo que corta el servidor
  nota.placeholder = 'Si quieres decir algo (opcional)';
  caja.appendChild(etiquetaDe('Nota', nota));

  var cuantos = document.createElement('p');
  cuantos.className = 'obraHuecos';
  caja.appendChild(cuantos);

  var boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'boton';
  boton.textContent = 'Pedirlas';
  boton.disabled = true;
  caja.appendChild(boton);

  /* CUANTOS DIAS SON, dicho ANTES de pulsar. Asi se ve el dedazo -un año mal escrito son 400
     dias- cuando todavia es gratis verlo. */
  function repasa() {
    var d = desde.value, h = hasta.value;
    if (!d || !h) { cuantos.textContent = ''; boton.disabled = true; return; }
    if (h < d) {
      cuantos.textContent = 'El ultimo dia es anterior al primero.';
      boton.disabled = true;
      return;
    }
    var n = Math.round((new Date(h) - new Date(d)) / 86400000) + 1;
    cuantos.textContent = 'Son ' + diasDicho(n) + ', contando los dos extremos.';
    boton.disabled = false;
  }
  desde.addEventListener('change', repasa);
  hasta.addEventListener('change', repasa);

  boton.addEventListener('click', function () {
    if (boton.disabled) return;
    boton.disabled = true;
    boton.textContent = 'Un momento...';
    pide('vacaciones_pedir',
      { desde: deDiaMes(desde.value), hasta: deDiaMes(hasta.value), nota: nota.value },
      function (r) {
        if (!r || !r.ok) {
          boton.disabled = false;
          boton.textContent = 'Pedirlas';
          var mal = document.createElement('p');
          mal.className = 'aviso';
          mal.textContent = (r && r.dilo) || 'No he podido pedirlas. Vuelve a probar.';
          caja.appendChild(mal);
          return;
        }
        /* Se vuelve a preguntar a la hoja en vez de pintar lo que creia el movil: si dos
           peticiones se cruzan, la buena es la de la hoja. */
        llenaVacaciones('mis_vacaciones', cuerpo);
      });
  });

  return caja;
}

function etiquetaDe(texto, campo) {
  var caja = document.createElement('label');
  var t = document.createElement('span');
  t.textContent = texto;
  caja.appendChild(t);
  caja.appendChild(campo);
  return caja;
}

/* El campo `date` del movil da "2027-05-03" y la hoja de Eric se lee en "03/05/2027". El servidor
   entiende las dos, pero se manda como la hoja para que lo que se escriba ahi se parezca a lo que
   ya hay escrito a mano. */
function deDiaMes(iso) {
  var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? (m[3] + '/' + m[2] + '/' + m[1]) : String(iso || '');
}

/* ------------------------------------------------------------------ retirar (lo propio) */
function botonDeRetirar(v, cuerpo) {
  var boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'boton botonFlojo';
  boton.textContent = 'Retirar esta peticion';
  boton.addEventListener('click', function () {
    if (boton.disabled) return;
    boton.disabled = true;
    boton.textContent = 'Un momento...';
    /* LA CLAVE Y LA FECHA VAN CON LA FILA (18-12-2026). El numero de fila solo no basta: si la
       hoja se ordena o le meten una fila entre que esto se pinta y alguien pulsa, la fila 7 ya no
       es la misma peticion. El servidor compara estos dos con lo que pone la hoja y no escribe si
       no cuadran. */
    pide('vacaciones_retirar', { fila: v.fila, clave: v.clave, desde: v.desde }, function (r) {
      if (!r || !r.ok) {
        boton.disabled = false;
        boton.textContent = 'Retirar esta peticion';
        var mal = document.createElement('p');
        mal.className = 'aviso';
        mal.textContent = (r && r.dilo) || 'No he podido retirarla.';
        boton.parentNode.appendChild(mal);
        return;
      }
      llenaVacaciones('mis_vacaciones', cuerpo);
    });
  });
  return boton;
}

/* ------------------------------------------------------------------ responder (el jefe)
 *
 * DOS BOTONES Y NINGUNA PREGUNTA DE "¿ESTAS SEGURO?". Lo que se hace aqui no borra nada y se
 * puede arreglar en la hoja, asi que una confirmacion de mas solo enseña a pulsar sin leer. Lo
 * que SI hay es que denegar no esta pegado a aprobar por accidente: van en ese orden porque
 * aprobar es lo que se hace casi siempre.
 */
function botonesDeResponder(v, cuerpo) {
  var caja = document.createElement('div');
  caja.className = 'obraBotones';

  function manda(respuesta, boton, otro) {
    if (boton.disabled) return;
    boton.disabled = true; otro.disabled = true;
    boton.textContent = 'Un momento...';
    /* De quien es y desde cuando, igual que al retirar y por lo mismo: aqui el jefe puede tocar
       las de cualquiera, asi que una fila movida es aprobarle las vacaciones a quien no era. */
    pide('vacaciones_responder',
      { fila: v.fila, respuesta: respuesta, clave: v.clave, desde: v.desde }, function (r) {
      if (!r || !r.ok) {
        boton.disabled = false; otro.disabled = false;
        boton.textContent = respuesta === 'si' ? 'Aprobar' : 'Denegar';
        var mal = document.createElement('p');
        mal.className = 'aviso';
        mal.textContent = (r && r.dilo) || 'No he podido contestar.';
        caja.appendChild(mal);
        return;
      }
      llenaVacaciones('vacaciones_todas', cuerpo);
    });
  }

  var si = document.createElement('button');
  si.type = 'button';
  si.className = 'boton';
  si.textContent = 'Aprobar';
  var no = document.createElement('button');
  no.type = 'button';
  no.className = 'boton botonFlojo';
  no.textContent = 'Denegar';

  si.addEventListener('click', function () { manda('si', si, no); });
  no.addEventListener('click', function () { manda('no', no, si); });

  caja.appendChild(si);
  caja.appendChild(no);
  return caja;
}

function diasDicho(n) {
  var x = Number(n) || 0;
  return x === 1 ? '1 dia' : (Math.round(x * 100) / 100) + ' dias';
}

/* Esto cambio de sentido el 18-12-2026. Antes decia que el programa no podia restar; ahora la
   columna existe y lo que falta es el numero DE ESA FICHA, asi que se dice de quien es el
   arreglo. Es la misma forma de avisar que la de la clave de fichaje: el empleado no tiene que
   adivinar a quien preguntar. */
function avisoDiasAlAno() {
  var p = document.createElement('p');
  p.className = 'obraHuecos';
  p.textContent = 'No puedo decir los que quedan porque tu ficha no tiene puestos los dias de ' +
                  'vacaciones al año. Diselo a Eric y lo pone en un minuto.';
  return p;
}

function pintaTareas(cuerpo, r) {
  cuerpo.textContent = '';
  var tareas = r.tareas || [];
  var t = r.total || { cuantas: 0, altas: 0, tarde: 0 };

  if (!tareas.length) {
    cuerpo.appendChild(nadaQue('No tienes nada pendiente apuntado.'));
    return;
  }

  var cab = document.createElement('div');
  cab.className = t.tarde ? 'siguiente' : 'tarjeta';
  var cuantas = document.createElement('p');
  cuantas.className = 'siguienteCuando';
  cuantas.textContent = t.cuantas === 1 ? '1 pendiente' : t.cuantas + ' pendientes';
  cab.appendChild(cuantas);
  var dice = document.createElement('p');
  dice.className = 'siguienteQue';
  if (t.tarde) dice.textContent = t.tarde === 1 ? '1 va tarde' : t.tarde + ' van tarde';
  else if (t.altas) dice.textContent = t.altas === 1 ? '1 urgente' : t.altas + ' urgentes';
  else dice.textContent = 'Nada urgente';
  cab.appendChild(dice);
  cuerpo.appendChild(cab);

  for (var i = 0; i < tareas.length; i++) cuerpo.appendChild(filaTarea(tareas[i]));
}

function filaTarea(t) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta tarea' + (t.tarde || t.urgencia === 'alta' ? ' obraAvisa' : '');

  var que = document.createElement('p');
  que.className = 'obraNombre';
  que.textContent = t.que;                   // lo dicta una persona: textContent
  caja.appendChild(que);

  var trozos = [];
  if (t.deQue) trozos.push(t.deQue);
  if (t.urgencia === 'alta') trozos.push('urgente');
  if (trozos.length) {
    var de = document.createElement('p');
    de.className = 'obraEstado';
    de.textContent = trozos.join(' · ');
    caja.appendChild(de);
  }

  if (t.para) {
    var p = document.createElement('p');
    p.className = t.tarde ? 'obraFalta' : 'obraHuecos';
    p.textContent = (t.tarde ? 'Era para el ' : 'Para el ') + diaCorto(t.para);
    caja.appendChild(p);
  }

  if (t.notas) {
    var n = document.createElement('p');
    n.className = 'obraHuecos';
    n.textContent = t.notas;
    caja.appendChild(n);
  }

  return caja;
}

/* ---------------------------------------------------------------------------------- LOS PEDIDOS

   Que se le ha pedido a cada proveedor para cada obra. Agrupado por obra y proveedor, que es
   como se pregunta por teléfono. */
function llenaPedidos() {
  pide('pedidos_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir los pedidos.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaPedidos(cuerpo, r);
  });
}

function pintaPedidos(cuerpo, r) {
  cuerpo.textContent = '';
  var pedidos = r.pedidos || [];
  if (!pedidos.length) {
    cuerpo.appendChild(nadaQue('No hay ningún pedido apuntado.'));
    return;
  }
  var t = r.total || { grupos: 0, lineas: 0 };
  var cab = document.createElement('p');
  cab.className = 'seccion';
  cab.textContent = (t.grupos === 1 ? '1 pedido' : t.grupos + ' pedidos') +
                    ' · ' + (t.lineas === 1 ? '1 línea' : t.lineas + ' líneas');
  cuerpo.appendChild(cab);

  for (var i = 0; i < pedidos.length; i++) cuerpo.appendChild(tarjetaPedido(pedidos[i]));
}

function tarjetaPedido(p) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta pedido';

  var tit = document.createElement('p');
  tit.className = 'obraNombre';
  tit.textContent = p.proveedor;
  caja.appendChild(tit);

  var de = document.createElement('p');
  de.className = 'obraEstado';
  var trozos = [p.obra];
  if (p.estado) trozos.push(p.estado);
  if (p.creado) trozos.push(diaCorto(p.creado));
  de.textContent = trozos.join(' · ');
  caja.appendChild(de);

  /* LAS LINEAS, TAL CUAL VAN EN EL CORREO. Es lo que hay que poder leer en voz alta cuando el
     proveedor pregunta que se pidio. */
  var lista = document.createElement('div');
  lista.className = 'lineas';
  for (var i = 0; i < (p.lineas || []).length; i++) {
    var l = document.createElement('p');
    l.className = 'linea';
    l.textContent = p.lineas[i].que;         // la escribe una persona: textContent
    lista.appendChild(l);
  }
  caja.appendChild(lista);

  return caja;
}

/* LOS AGENTES (12-12-2026). La tarjeta que faltaba del panel de mesa, y la razon por la que
   habia que abrir el panel aparte: saber si los que trabajan de noche han trabajado. */
function llenaAgentes() {
  pide('agentes_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido mirar como van los agentes.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaAgentes(cuerpo, r);
  });
}

/* La hora importa aqui mas que en ninguna otra pantalla: lo que se quiere saber es si corrio
   ANOCHE. Por eso "hoy" y "ayer" se dicen con esas palabras, que es como lo piensa uno. */
function cuandoCorto(iso) {
  if (!iso) return 'sin noticias';
  var d = new Date(iso);
  if (isNaN(d.getTime())) return '';

  var dd = function (n) { return (n < 10 ? '0' : '') + n; };
  var hora = d.getHours() + ':' + dd(d.getMinutes());

  var hoy = new Date();
  var mismoDia = function (a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
  };
  if (mismoDia(d, hoy)) return 'hoy, ' + hora;

  var ayer = new Date(hoy.getTime() - 864e5);
  if (mismoDia(d, ayer)) return 'ayer, ' + hora;

  var corto = ['ene', 'feb', 'mar', 'abr', 'may', 'jun',
               'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][d.getMonth()] || '';
  var texto = d.getDate() + ' ' + corto;
  if (d.getFullYear() !== hoy.getFullYear()) texto += ' ' + d.getFullYear();
  return texto + ', ' + hora;
}

function pintaAgentes(cuerpo, r) {
  cuerpo.textContent = '';
  var c = r.cuantos || {};

  var cifras = document.createElement('div');
  cifras.className = 'cifras';
  cifras.appendChild(unaCifra('TRABAJAN SOLOS', String(c.automaticos || 0)));
  cifras.appendChild(unaCifra('HAN FALLADO', String(c.fallando || 0)));
  cifras.appendChild(unaCifra('SIN NOTICIAS', String(c.tarde || 0)));
  cuerpo.appendChild(cifras);

  /* Si no hay nada que mirar se dice con todas las letras. Una pantalla de agentes en blanco
     parece que esta rota, y lo que suele pasar es que todo va bien. */
  if (!(c.fallando || c.tarde)) {
    cuerpo.appendChild(nadaQue('Todos han corrido cuando tocaba.'));
  }

  cuerpo.appendChild(tituloDe('Cada uno', String((r.agentes || []).length)));
  for (var i = 0; i < (r.agentes || []).length; i++) {
    cuerpo.appendChild(tarjetaAgente(r.agentes[i]));
  }

  if ((r.ultimas || []).length) {
    cuerpo.appendChild(tituloDe('Lo ultimo que han hecho', ''));
    for (var j = 0; j < r.ultimas.length; j++) {
      cuerpo.appendChild(filaCorrida(r.ultimas[j]));
    }
  }
}

function tarjetaAgente(a) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta obra' + (a.mal || a.tarde ? ' obraAvisa' : '');

  var nombre = document.createElement('p');
  nombre.className = 'obraNombre';
  nombre.textContent = a.nombre;             // lo escribe una persona en la hoja: textContent
  caja.appendChild(nombre);

  var estado = document.createElement('p');
  estado.className = 'obraEstado';
  /* Lo que se dice de cada uno, en este orden: lo que esta mal primero. Un agente a demanda no
     tiene horario, asi que no se le pone cara de retrasado por llevar parado. */
  if (a.mal) estado.textContent = 'Ha fallado · ' + cuandoCorto(a.ultima);
  else if (a.tarde && !a.ultima) estado.textContent = 'No ha corrido nunca';
  else if (a.tarde) estado.textContent = 'Sin noticias desde ' + cuandoCorto(a.ultima);
  else if (a.aDemanda) estado.textContent = 'A demanda · ' + cuandoCorto(a.ultima);
  else estado.textContent = 'Al dia · ' + cuandoCorto(a.ultima);
  caja.appendChild(estado);

  if (a.que) {
    var que = document.createElement('p');
    que.className = 'obraHuecos';
    que.textContent = a.que;
    caja.appendChild(que);
  }

  /* El detalle solo cuando ha ido mal: es donde pone por que. El resto del tiempo sobra. */
  if (a.mal && a.detalle) {
    var por = document.createElement('p');
    por.className = 'obraFalta';
    por.textContent = a.detalle;
    caja.appendChild(por);
  }

  if (a.horario) {
    var cuando = document.createElement('p');
    cuando.className = 'bajo';
    cuando.textContent = a.horario;
    caja.appendChild(cuando);
  }

  return caja;
}

function filaCorrida(c) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta tarea' + (c.mal ? ' obraAvisa' : '');

  var quien = document.createElement('p');
  quien.className = 'obraNombre';
  quien.textContent = c.agente;
  caja.appendChild(quien);

  var cuando = document.createElement('p');
  cuando.className = 'obraEstado';
  cuando.textContent = cuandoCorto(c.cuando) + (c.estado ? ' · ' + c.estado : '');
  caja.appendChild(cuando);

  if (c.detalle) {
    var d = document.createElement('p');
    d.className = 'obraHuecos';
    d.textContent = c.detalle;
    caja.appendChild(d);
  }

  return caja;
}

/* TU MESA (13-12-2026). Los documentos que esperan que Eric decida, traidos del panel tal cual
   (Eric: "no lo repitas, copialo y pegalo"). El orden y lo que dice cada linea son los de alli.

   AQUI NO SE APLICA NADA, SOLO SE MIRA, igual que en el panel: se aplican marcando la casilla
   en la hoja. Una pantalla que pueda tocar la contabilidad desde el movil es otra conversacion.

   LOS IMPORTES DE ESTA PANTALLA SI SON EUROS, y esto hay que decirlo porque el mismo dia se
   encontro la pantalla de obras enseñando euros donde habia pedidos. Aqui se comprobo en la
   hoja: la columna se llama Importe y trae 1087,95. */
function llenaMesa() {
  pide('mesa_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir tu mesa.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaMesa(cuerpo, r);
  });
}

function pintaMesa(cuerpo, r) {
  cuerpo.textContent = '';
  var mesa = r.mesa || [];

  if (!mesa.length) {
    var vacio = document.createElement('p');
    vacio.className = 'bajo';
    vacio.textContent = 'Nada esperando. Todo lo que ha llegado está emparejado.';
    cuerpo.appendChild(vacio);
    return;
  }

  /* CUANTOS ESPERAN, lo primero. Es la cifra que decide si merece la pena ponerse ahora. */
  var cab = document.createElement('div');
  cab.className = 'siguiente';
  var cuantos = document.createElement('p');
  cuantos.className = 'siguienteCuando';
  cuantos.textContent = r.total === 1 ? '1 por decidir' : r.total + ' por decidir';
  cab.appendChild(cuantos);
  var conPedido = 0;
  for (var k = 0; k < mesa.length; k++) if (mesa[k].pedido) conPedido++;
  var que = document.createElement('p');
  que.className = 'siguienteQue';
  que.textContent = conPedido
    ? (conPedido === 1 ? '1 ya encaja con un pedido' : conPedido + ' ya encajan con un pedido')
    : 'Ninguno encaja con un pedido todavía';
  cab.appendChild(que);
  var nota = document.createElement('p');
  nota.className = 'suDia';
  nota.textContent = 'Se aplican marcando la casilla en la hoja. Aquí sólo se miran.';
  cab.appendChild(nota);
  cuerpo.appendChild(cab);

  for (var i = 0; i < mesa.length; i++) cuerpo.appendChild(tarjetaMesa(mesa[i]));

  if (r.total > mesa.length) {
    var mas = document.createElement('p');
    mas.className = 'bajo';
    mas.textContent = 'Y ' + (r.total - mesa.length) + ' más en la pestaña "Propuestas docs".';
    cuerpo.appendChild(mas);
  }
}

function tarjetaMesa(d) {
  var caja = document.createElement('div');
  /* El que NO tiene pedido es el que hay que investigar: va marcado, como en el panel. */
  caja.className = 'tarjeta obra' + (d.pedido ? '' : ' obraAvisa');

  var tit = document.createElement('p');
  tit.className = 'obraNombre';
  /* "Documento de Jualmi" cuando el tipo es "Otro": asi lo decia el panel, porque "Otro Jualmi"
     no se entiende. */
  tit.textContent = (d.tipo === 'Otro' ? 'Documento de ' + d.proveedor
                                       : (d.tipo + ' ' + d.proveedor).trim()) +
                    (d.numero ? ' · ' + d.numero : '');
  caja.appendChild(tit);

  var est = document.createElement('p');
  est.className = 'obraEstado';
  est.textContent = d.pedido
    ? ('Encaja con ' + d.pedido + (d.confianza ? ' · confianza ' + d.confianza : ''))
    : 'Sin pedido';
  caja.appendChild(est);

  /* EL MOTIVO ES LA LINEA QUE IMPORTA: es lo que el revisor ha visto y por lo que no se atreve
     a aplicarlo solo. Va antes que las cifras, como "qué falta" en las obras. */
  if (d.motivo) {
    var m = document.createElement('p');
    m.className = 'obraFalta';
    m.textContent = d.motivo;             // lo escribe el revisor: textContent, nunca HTML
    caja.appendChild(m);
  }

  var cifras = document.createElement('div');
  cifras.className = 'cifras';
  cifras.appendChild(unaCifra('Importe', d.importe ? euros(d.importe) : 'sin importe'));
  cifras.appendChild(unaCifra('Fecha', d.cuando ? diaCorto(d.cuando) : '—'));
  caja.appendChild(cifras);

  if (d.obra) {
    var o = document.createElement('p');
    o.className = 'obraHuecos';
    o.textContent = d.obra;
    caja.appendChild(o);
  }

  return caja;
}

/* ------------------------------------------------------------------------------- FICHAR
 *
 * La unica pantalla de esta aplicacion que NO es de Eric: la abren los empleados, y lo que se
 * escribe aqui son las horas que cobra la gente. Por eso se mira cada detalle dos veces.
 *
 * TRES COSAS QUE PARECEN DE ADORNO Y NO LO SON:
 *
 *   1. EL BOTON SE BLOQUEA al pulsarlo. Un toque de mas en un movil con el dedo frio abre y
 *      cierra la jornada en el mismo segundo, y entonces alguien ha trabajado 0 horas.
 *   2. SE DICE QUE SE GUARDA EL SITIO, en la propia pantalla y antes de pulsar. Guardar donde
 *      ficha alguien sin decirselo no es un detalle de diseño: es lo que convierte una
 *      herramienta de trabajo en vigilancia a escondidas.
 *   3. SI NO HAY UBICACION, SE FICHA IGUAL. Se intenta ocho segundos y se sigue. Dejar a alguien
 *      sin poder fichar porque su movil no coge señal dentro de la nave seria un fallo peor que
 *      el que se intenta evitar: el fichaje es obligatorio, saber el sitio es un extra.
 *
 * La HORA no se manda nunca desde aqui. La pone el servidor. Lo que se manda es, como mucho, un
 * par de coordenadas.
 */
function llenaFicha() {
  pide('ficha_ver', {}, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir tu ficha.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaFicha(cuerpo, r);
  });
}

function pintaFicha(cuerpo, r) {
  cuerpo.textContent = '';

  /* Lo primero y lo mas grande: si estas dentro o fuera. Es lo unico que alguien mira a las siete
     de la mañana con una mano ocupada. */
  var caja = document.createElement('div');
  caja.className = r.dentro ? 'siguiente' : 'tarjeta';

  var estado = document.createElement('p');
  estado.className = 'siguienteCuando';
  estado.textContent = r.dentro ? 'Dentro desde las ' + r.entrada : 'Fuera';
  caja.appendChild(estado);

  var dice = document.createElement('p');
  dice.className = 'siguienteQue';
  if (r.dentro) dice.textContent = 'Jornada abierta';
  else if (r.entrada && r.salida) dice.textContent = 'Hoy: ' + r.entrada + ' a ' + r.salida +
                                                     (r.horasHoy ? ' · ' + r.horasHoy + ' h' : '');
  else dice.textContent = 'Hoy todavia no has fichado';
  caja.appendChild(dice);
  cuerpo.appendChild(caja);

  var boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'fichaBoton' + (r.dentro ? ' fichaSalgo' : '');
  boton.textContent = r.dentro ? 'Salgo' : 'Entro';
  boton.addEventListener('click', function () { fichar(boton); });
  cuerpo.appendChild(boton);

  var aviso = document.createElement('p');
  aviso.className = 'fichaNota';
  aviso.textContent = 'Al fichar se guarda la hora y el sitio donde estas en ese momento. ' +
                      'Solo en ese momento: no se mira donde estas en ningun otro.';
  cuerpo.appendChild(aviso);

  /* `semana` es un objeto {horas, dias, abiertas}, no un numero. Pegarlo tal cual escribia
     "[object Object] h" en la pantalla del empleado: estaba asi desde que se hizo y no lo vio
     nadie porque nunca se abrio con datos de verdad. Se arregla aqui, no en el servidor, porque
     lo que hace falta de ahi son las tres cosas. */
  var sem = document.createElement('p');
  sem.className = 'fichaSemana';
  var h = r.semana && typeof r.semana.horas === 'number' ? r.semana.horas : 0;
  sem.textContent = 'Esta semana llevas ' + h + ' h.' +
    (r.semana && r.semana.abiertas ? ' Tienes ' + r.semana.abiertas +
      (r.semana.abiertas === 1 ? ' jornada sin cerrar.' : ' jornadas sin cerrar.') : '');
  cuerpo.appendChild(sem);

  /* SUS CORRECCIONES, en su propia pantalla. Si Eric le arregla una salida olvidada, lo tiene
     que ver el, no solo el jefe: es su jornada y son sus horas. */
  for (var i = 0; i < (r.corregido || []).length; i++) {
    var co = r.corregido[i];
    var linea = document.createElement('p');
    linea.className = 'ficRastro';
    linea.textContent = co.fecha + ': se corrigio la ' + co.que + ' (antes ' +
                        (co.antes || 'sin marcar') + ', ahora ' + co.ahora + ') · ' +
                        co.quien + ' · ' + co.cuando + (co.motivo ? ' · ' + co.motivo : '');
    cuerpo.appendChild(linea);
  }
}

/* LA POSICION, UNA VEZ. Se pide, se espera como mucho ocho segundos y se sigue con lo que haya.
   El `cuando` se llama SIEMPRE y SOLO UNA VEZ: sin el candado, un navegador que conteste tarde y
   el reloj a la vez ficharian dos veces, que en esta pantalla significa abrir y cerrar la
   jornada de alguien sin que se entere. */
function dondeEstoy(cuando) {
  var yaEsta = false;
  var acabar = function (sitio) {
    if (yaEsta) return;
    yaEsta = true;
    cuando(sitio);
  };
  if (!navigator.geolocation) { acabar(null); return; }
  var reloj = setTimeout(function () { acabar(null); }, 8000);
  try {
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        clearTimeout(reloj);
        acabar({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      function () { clearTimeout(reloj); acabar(null); },
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 0 }
    );
  } catch (e) {
    clearTimeout(reloj);
    acabar(null);
  }
}

function fichar(boton) {
  boton.disabled = true;
  boton.textContent = 'Un momento…';
  dondeEstoy(function (sitio) {
    pide('ficha_fichar', { sitio: sitio }, function (r) {
      var cuerpo = $('pantallaCuerpo');
      if (!r || !r.ok) {
        boton.disabled = false;
        boton.textContent = 'Reintentar';
        var mal = document.createElement('p');
        mal.className = 'aviso';
        mal.textContent = (r && r.dilo) || 'No he podido fichar. Avisa a Eric.';
        cuerpo.appendChild(mal);
        return;
      }
      /* Se repinta con lo que ha contestado el SERVIDOR, no con lo que creiamos aqui: si por lo
         que sea no se guardo, la pantalla no puede decir que si. */
      if (r.estado && r.estado.ok) pintaFicha(cuerpo, r.estado);
      else llenaFicha();

      var bien = document.createElement('p');
      bien.className = 'fichaHecho';
      bien.textContent = r.dilo + (r.donde && r.donde !== 'Sin ubicacion' ? ' · ' + r.donde : '');
      cuerpo.appendChild(bien);
    });
  });
}

/* ---------------------------------------------------- FICHAJES (LA PANTALLA DEL JEFE)
 *
 * Se llamaba "Fichajes de todos" hasta el 26-12-2026; el rotulo es ahora "Fichajes" a secas.
 *
 * La otra cara de la pantalla de arriba: la del jefe. Hasta hoy Eric no veia los fichajes en la
 * app y los olvidos se arreglaban editando la hoja a mano, o sea pisando lo que habia escrito el
 * trabajador. Aqui el fichaje original no se toca: la correccion se guarda aparte y esta
 * pantalla enseña LAS DOS COSAS, la hora buena y la que habia.
 *
 * SE ENSEÑA LO QUE HABIA AUNQUE SEA FEO. La tentacion es enseñar solo la hora corregida, que
 * queda mas limpio. Pero entonces una correccion no se distingue de un fichaje normal, y lo que
 * hace creible a un registro de jornada es justo poder ver que se cambio y quien lo cambio.
 */
var FICHAJES_ATRAS = 0;        // 0 es esta semana, 1 la pasada; lo cuenta el servidor

function llenaFichajes() {
  pide('fichajes_ver', { atras: FICHAJES_ATRAS }, function (r) {
    var cuerpo = $('pantallaCuerpo');
    cuerpo.textContent = '';
    if (!r || !r.ok) {
      var mal = document.createElement('p');
      mal.className = 'aviso';
      mal.textContent = (r && r.dilo) || 'No he podido abrir los fichajes.';
      cuerpo.appendChild(mal);
      return;
    }
    pintaFichajes(cuerpo, r);
  });
}

function pintaFichajes(cuerpo, r) {
  cuerpo.textContent = '';

  var cabeza = document.createElement('div');
  cabeza.className = 'ficTira';

  var atras = document.createElement('button');
  atras.type = 'button';
  atras.className = 'ficPaso';
  atras.textContent = '‹ anterior';
  atras.addEventListener('click', function () { FICHAJES_ATRAS++; llenaFichajes(); });
  cabeza.appendChild(atras);

  var cual = document.createElement('span');
  cual.className = 'ficCual';
  cual.textContent = r.atras === 0 ? 'Esta semana' : ('Del ' + r.desde + ' al ' + r.hasta);
  cabeza.appendChild(cual);

  var alante = document.createElement('button');
  alante.type = 'button';
  alante.className = 'ficPaso';
  alante.textContent = 'siguiente ›';
  alante.disabled = r.atras === 0;        // no hay semanas del futuro que mirar
  alante.addEventListener('click', function () {
    if (FICHAJES_ATRAS > 0) FICHAJES_ATRAS--;
    llenaFichajes();
  });
  cabeza.appendChild(alante);
  cuerpo.appendChild(cabeza);

  if (!r.gente || !r.gente.length) {
    var nadie = document.createElement('p');
    nadie.className = 'fichaNota';
    nadie.textContent = 'No hay nadie dado de alta con clave de fichaje.';
    cuerpo.appendChild(nadie);
    return;
  }

  for (var i = 0; i < r.gente.length; i++) {
    cuerpo.appendChild(pintaPersonaFichajes(r.gente[i], r));
  }
}

function pintaPersonaFichajes(p, r) {
  var caja = document.createElement('div');
  caja.className = 'tarjeta';

  var nombre = document.createElement('p');
  nombre.className = 'siguienteCuando';
  nombre.textContent = p.nombre || p.clave;
  caja.appendChild(nombre);

  var suma = document.createElement('p');
  suma.className = 'siguienteQue';
  suma.textContent = p.horas + ' h' +
    (p.abiertas ? ' · ' + p.abiertas + (p.abiertas === 1 ? ' jornada sin cerrar' : ' jornadas sin cerrar') : '');
  caja.appendChild(suma);

  if (!p.dias.length) {
    var vacio = document.createElement('p');
    vacio.className = 'fichaNota';
    vacio.textContent = 'Ningun fichaje esta semana.';
    caja.appendChild(vacio);
    return caja;
  }

  for (var i = 0; i < p.dias.length; i++) {
    caja.appendChild(pintaDiaFichaje(p, p.dias[i], r));
  }
  return caja;
}

function pintaDiaFichaje(p, d, r) {
  var fila = document.createElement('div');
  fila.className = 'ficDia' + (d.abierta ? ' ficAbierta' : '');

  var linea = document.createElement('p');
  linea.className = 'ficLinea';
  linea.textContent = d.fecha + '  ·  ' + (d.entrada || '—') + ' a ' + (d.salida || '—') +
                      (d.horas === null ? '' : '  ·  ' + d.horas + ' h') +
                      (d.donde ? '  ·  ' + d.donde : '');
  fila.appendChild(linea);

  /* Lo que habia antes de cada correccion, con quien y cuando. Esto es lo que hace que la
     correccion sea un rastro y no una enmienda. */
  for (var k = 0; k < (d.corregido || []).length; k++) {
    var co = d.corregido[k];
    var rastro = document.createElement('p');
    rastro.className = 'ficRastro';
    rastro.textContent = 'Corregida la ' + co.que + ': antes ' + (co.antes || 'sin marcar') +
                         ' · ' + co.quien + ' · ' + co.cuando + (co.motivo ? ' · ' + co.motivo : '');
    fila.appendChild(rastro);
  }

  if (d.abierta) {
    var falta = document.createElement('p');
    falta.className = 'ficRastro';
    falta.textContent = 'Sin salida. Las horas de ese dia no se cuentan hasta que se cierre.';
    fila.appendChild(falta);
  }

  fila.appendChild(botonCorrige(p, d, 'entrada'));
  fila.appendChild(botonCorrige(p, d, 'salida'));
  return fila;
}

function botonCorrige(p, d, que) {
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'ficCorrige';
  b.textContent = 'Corregir ' + que;
  b.addEventListener('click', function () { abreCorrige(b, p, d, que); });
  return b;
}

/* El formulario se abre AQUI MISMO, debajo del dia. Nada de ventanas del navegador: dentro de la
   app no se ven (y `prompt` no funciona en varios sitios donde esto se abre). */
function abreCorrige(boton, p, d, que) {
  if (boton.dataset.abierto === 'si') return;
  boton.dataset.abierto = 'si';

  var caja = document.createElement('div');
  caja.className = 'ficForm';

  var hora = document.createElement('input');
  hora.type = 'time';
  hora.className = 'ficHora';
  hora.value = (que === 'entrada' ? d.entrada : d.salida) || '';
  caja.appendChild(hora);

  var motivo = document.createElement('input');
  motivo.type = 'text';
  motivo.className = 'ficMotivo';
  motivo.placeholder = 'Por que (se queda escrito)';
  motivo.maxLength = 200;
  caja.appendChild(motivo);

  var guarda = document.createElement('button');
  guarda.type = 'button';
  guarda.className = 'ficGuarda';
  guarda.textContent = 'Guardar';
  guarda.addEventListener('click', function () {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(hora.value)) {
      avisaCorrige(caja, 'La hora se escribe como 08:00 o 17:30.');
      return;
    }
    /* Bloqueado mientras va: dos toques serian dos correcciones de lo mismo, y las dos quedarian
       escritas para siempre en el rastro. */
    guarda.disabled = true;
    guarda.textContent = 'Un momento…';
    pide('fichajes_corregir', {
      clave: p.clave, fecha: d.fecha, que: que, ahora: hora.value, motivo: motivo.value
    }, function (res) {
      if (!res || !res.ok) {
        guarda.disabled = false;
        guarda.textContent = 'Reintentar';
        avisaCorrige(caja, (res && res.dilo) || 'No he podido corregirlo.');
        return;
      }
      llenaFichajes();        // se repinta con lo que dice el servidor, no con lo que creiamos
    });
  });
  caja.appendChild(guarda);

  boton.parentNode.appendChild(caja);
  hora.focus();
}

function avisaCorrige(caja, texto) {
  var ya = caja.querySelector('.ficMal');
  if (!ya) {
    ya = document.createElement('p');
    ya.className = 'ficMal';
    caja.appendChild(ya);
  }
  ya.textContent = texto;
}

/* LA CHARLA (12-12-2026). Lo que se dicen Eric y Jarvis, dentro de la app.
   NO guarda nada: el hilo lo lleva el cerebro, que es el mismo del chat y el de la voz. Aqui
   solo se ve lo dicho en esta pantalla desde que se abrio, que es lo que uno espera de una
   conversacion. */
var CHARLA = [];

/* EL ORBE y LA VOZ viven en orbe.js y voz.js, al lado de la app, y los comparte con la pagina
   de voz. Se montan UNA VEZ y se guardan aqui: si se montaran cada vez que se abre la pantalla,
   cada visita dejaria otro bucle de dibujo girando de fondo, y el movil se iria calentando sin
   que se vea por que. */
var ORBE = null, VOZ = null;

/* `donde` es el sitio donde montarse. Desde el 13-12-2026 esto se usa en DOS sitios: la portada de
   dentro (lo primero que se ve al entrar) y la pantalla #jarvis de siempre, que sigue existiendo
   porque hay enlaces guardados que apuntan ahi. Sin el parametro, se monta en la pantalla, como
   antes. El orbe y la voz se montan UNA VEZ y se mudan al canvas nuevo: por eso se puede pintar
   en un sitio y en otro sin dejar dos bucles de dibujo girando. */
function llenaJarvis(donde) {
  var cuerpo = donde || $('pantallaCuerpo');
  cuerpo.textContent = '';

  /* EL ORBE, ARRIBA DEL TODO (Eric, 13-12-2026: "quiero que haya el orbe para hablar con el
     como en el panel"). Se toca y escucha; se vuelve a tocar y para. Debajo, el rotulo dice en
     que anda, porque un dibujo bonito que no dice si te esta oyendo no sirve de nada. */
  var sitio = document.createElement('div');
  sitio.className = 'tarjeta sitioOrbe';

  var lienzo = document.createElement('canvas');
  lienzo.className = 'elOrbe';
  lienzo.setAttribute('width', '520');
  lienzo.setAttribute('height', '520');
  sitio.appendChild(lienzo);

  var rotulo = document.createElement('p');
  rotulo.className = 'rotuloOrbe';
  sitio.appendChild(rotulo);

  cuerpo.appendChild(sitio);

  /* El cajon de escribir va ARRIBA a proposito: en el movil, con el teclado abierto, lo de
     abajo queda tapado. Y el boton de dictar del teclado es el que convierte esto en hablar. */
  var caja = document.createElement('div');
  caja.className = 'tarjeta hablarle';

  var campo = document.createElement('textarea');
  campo.className = 'dime';
  campo.setAttribute('rows', '3');
  campo.setAttribute('placeholder', 'Dile algo. Para hablarle, el microfono del teclado.');
  caja.appendChild(campo);

  var manda = document.createElement('button');
  manda.className = 'boton';
  manda.setAttribute('type', 'button');
  manda.textContent = 'Preguntar';
  caja.appendChild(manda);

  cuerpo.appendChild(caja);

  var hilo = document.createElement('div');
  hilo.className = 'hilo';
  cuerpo.appendChild(hilo);

  /* AQUI HABIA UN ENLACE, "Conduciendo: habla sola", QUE LLEVABA A LA PAGINA DE VOZ. SE QUITA
     (Eric, 16-12-2026), y no por estetica. Sus palabras: *"a mi me sirve el del coche pero ya no
     hace falta, con saber que apretando el orbe ya inicio conversacion, no hace falta ponerlo
     escrito, y para los trabajadores, no quiero que se distraigan en el coche"*.
     O sea dos razones distintas: a el no le hace falta el cartel porque ya se lo sabe, y a un
     trabajador **invitarle a hablar con el movil conduciendo es lo ultimo que queremos**. Lo que
     Eric quiere de ellos es al reves: que cuando PAREN le cuenten como fue -"ya he montado
     Hospitalet, pero han faltado dos tableros de 60x60"- y que Jarvis lo deje anotado.
     LA PAGINA DE VOZ NO SE BORRA: sigue en `web/jarvis_voz.html` y quien sepa la direccion entra.
     Lo unico que desaparece es el cartel que la ofrecia desde aqui. */

  pintaCharla(hilo);

  /* ----------------------------------------------------------------- el orbe y la voz */
  if (!ORBE && typeof montaOrbe === 'function') ORBE = montaOrbe(lienzo);
  else if (ORBE) ORBE.mudate(lienzo);          // la pantalla se vuelve a pintar: el canvas es otro
  if (!VOZ && typeof montaVoz === 'function') VOZ = montaVoz();

  function diQueAnda(q) { rotulo.textContent = q; }

  if (!ORBE) {
    /* Si orbe.js no ha cargado, la charla tiene que seguir funcionando igual. */
    sitio.hidden = true;
  } else if (!VOZ || !VOZ.puedeOir) {
    diQueAnda('Este navegador no trae microfono. Escribele.');
  } else {
    diQueAnda('Tocame y hablame');
  }

  var enviando = false;

  /* Tocar el orbe: si esta escuchando, para; si esta hablando, callalo; si no, escucha. */
  lienzo.onclick = function () {
    if (!VOZ) return;
    if (VOZ.escuchando()) { VOZ.para(); return; }
    if (ORBE && ORBE.modo() === 'hablando') { VOZ.callar(); ORBE.modo('listo'); diQueAnda('Tocame y hablame'); return; }
    if (enviando) return;
    if (!VOZ.puedeOir) return;

    ORBE.modo('oyendo');
    diQueAnda('Te escucho');
    VOZ.escucha({
      alOir: function (trozo) { campo.value = trozo; ORBE.golpe(0.25); },
      alEntender: function (dicho) { campo.value = dicho; manda_(true); },
      alAcabar: function (dicho) {
        if (!dicho) { ORBE.modo('listo'); diQueAnda('No te he oido. Tocame otra vez.'); }
      },
      alFallar: function (porque) {
        ORBE.modo('listo');
        diQueAnda(porque === 'not-allowed' || porque === 'service-not-allowed'
                  ? 'No me dejas usar el microfono. Escribele.'
                  : 'No te he podido oir. Tocame otra vez.');
      }
    });
  };

  function manda_(enVozAlta) {
    var dicho = (campo.value || '').trim();
    if (!dicho || enviando) return;
    enviando = true;
    manda.textContent = 'Pensando...';
    campo.value = '';
    preguntaleAJarvis(dicho, enVozAlta, function (que) {
      if (que === 'pensando')  { diQueAnda('Pensando'); pintaCharla(hilo); }
      if (que === 'contestado') { enviando = false; manda.textContent = 'Preguntar'; pintaCharla(hilo); }
      if (que === 'hablando')  diQueAnda('Hablando. Tocame para callarme.');
      if (que === 'listo')     diQueAnda(VOZ && VOZ.puedeOir ? 'Tocame y hablame' : '');
    });
  }

  manda.onclick = function () { manda_(false); };
}

/* PREGUNTARLE, DESDE DONDE SEA (26-12-2026).
 *
 * Esto vivia dentro de `llenaJarvis`, porque hasta hoy solo se le hablaba desde la charla. Desde
 * que el orbe del rincon escucha el solo hay DOS sitios que preguntan, y dos copias de esto
 * acabarian diciendo cosas distintas: una apuntando en CHARLA y la otra no, una leyendo la
 * respuesta en voz alta y la otra callada. Una conversacion, un sitio donde se manda.
 *
 * `avisa(que)` es lo unico que cambia entre los dos: 'pensando', 'contestado', 'hablando',
 * 'listo'. Quien llama decide que hace con cada aviso -la charla repinta el hilo, el rincon solo
 * cambia su rotulo-, y lo que es de todos (apuntar en CHARLA, el modo del orbe, leerlo en voz
 * alta) se hace aqui una vez. */
function preguntaleAJarvis(dicho, enVozAlta, avisa) {
  dicho = (dicho || '').trim();
  if (!dicho) return;
  if (ORBE) ORBE.modo('pensando');
  CHARLA.push({ quien: 'eric', texto: dicho });
  avisa('pensando');

  /* AQUI HABIA UN PLAZO DE VEINTE SEGUNDOS, Y SE HA QUITADO (27-12-2026).
     Lo puse el 26-12 porque `pide()` no llamaba a su `cuando` cuando fallaba la red, y el orbe se
     quedaba girando en 'pensando' hasta recargar. Era un parche en una pantalla de dieciseis.
     Hoy el arreglo esta donde tenia que estar: `pide()` contesta siempre, y con su propio plazo.
     Dos plazos para lo mismo no es el doble de seguro, es la mitad de claro: el de aqui saltaba
     antes y habria contestado el por el otro. Si algun dia hace falta esperar menos en la charla
     que en el resto, se cambia el de `pide()` y se nota en las dieciseis a la vez. */
  pide('charla_habla', { dicho: dicho }, function (r) {
    /* Lo que conteste va al hilo, y lo que falle TAMBIEN: un error que solo sale por consola
       es un error que nadie ve, y aqui lo normal sera que falte la palabra de paso. */
    var bien = !!(r && r.ok);
    var texto = bien ? r.texto : ((r && r.dilo) || 'No he podido preguntarle.');
    CHARLA.push({ quien: 'jarvis', texto: texto, mal: !bien });
    avisa('contestado');

    /* SOLO SE LEE EN VOZ ALTA LO QUE SE PREGUNTO HABLANDO. Si uno escribe, es que no quiere
       que el movil se ponga a hablar: puede estar en una reunion o en casa de un cliente. */
    if (enVozAlta && bien && VOZ && VOZ.puedeHablar) {
      VOZ.decir(texto, {
        alEmpezar: function () { if (ORBE) ORBE.modo('hablando'); avisa('hablando'); },
        alPalabra: function () { if (ORBE) ORBE.golpe(0.45); },
        alAcabar:  function () { if (ORBE) ORBE.modo('listo'); avisa('listo'); }
      });
    } else {
      if (ORBE) ORBE.modo('listo');
      avisa('listo');
    }
  });
}

function pintaCharla(hilo) {
  hilo.textContent = '';
  if (!CHARLA.length) {
    /* AQUI NO VA NINGUNA FRASE (16-12-2026). Esta era la SEGUNDA copia de la que Eric mando quitar
       el mismo dia -*"elimina ese texto y ya esta"*-, y por eso le seguia saliendo en la pantalla
       despues de quitarla de la tarjeta: estaba escrita en dos sitios y solo se borro uno.
       Vale lo mismo que se escribio alli: **el dijo eliminar, no cambiar**, asi que tampoco se
       pone otra frase en su lugar, por mucho que apetezca llenar el hueco. Cualquiera que
       escribiera yo volveria a prometerle al trabajador algo en nombre de Eric. Si algun dia
       quiere una, ya dijo por donde va -su nomina, dejar dudas-, pero se le pregunta antes. */
    return;
  }
  /* Lo ultimo arriba: en el movil es lo que se ve sin mover el dedo. */
  for (var i = CHARLA.length - 1; i >= 0; i--) {
    var d = CHARLA[i];
    var caja = document.createElement('div');
    /* `turno` y no `dicho`: `.dicho` ya existe en el portal de fichar con otro sentido, y dos
       cosas distintas con la misma clase acaban heredando el tamaño de letra de la otra. */
    caja.className = 'tarjeta turno' + (d.quien === 'eric' ? ' turnoMio' : '') +
                     (d.mal ? ' obraAvisa' : '');

    var quien = document.createElement('p');
    quien.className = 'obraEstado';
    /* El NOMBRE que se lee; `d.quien` sigue siendo 'jarvis' a proposito: es la clave con la que
       van marcadas las charlas ya guardadas, y cambiarla dejaria sin nombre todo lo de antes. */
    quien.textContent = d.quien === 'eric' ? 'Tu' : 'EYWA';
    caja.appendChild(quien);

    var texto = document.createElement('p');
    texto.className = 'obraNombre';
    texto.textContent = d.texto;              // lo escribe una persona o el cerebro: textContent
    caja.appendChild(texto);

    hilo.appendChild(caja);
  }
}

function preguntaQuienSoy(token) {
  $('problema').hidden = true;
  TOKEN = token || '';
  /* El codigo del enlace va SOLO en esta primera pregunta, no en todas las peticiones: es para
     entrar la primera vez, y el servidor lo ignora si ya tienes acceso. */
  pide('quien_soy', INVITACION ? { invitacion: INVITACION } : {}, function (yo) {
    if (!yo || !yo.ok) {
      TOKEN = '';
      problema((yo && yo.dilo) || 'No he podido comprobar quien eres.');
      return;
    }
    YO = yo;
    /* El codigo se gasta en el servidor al canjearlo, pero aqui tambien se suelta: si el usuario
       sale y vuelve a entrar en la misma pantalla, no tiene sentido volver a mandarlo. */
    INVITACION = '';
    pinta(yo);
    /* LA PRIMERA VEZ SE LE DICE. Alguien que acaba de estrenar su acceso tiene que saber dos
       cosas: que ya esta dentro de verdad, y que a partir de ahora entra sin el enlace. Si no se
       le dice, guardara el enlace en favoritos y el dia que caduque creera que se ha roto algo. */
    if (yo.recienInvitado) {
      problema('Ya estas dentro, ' + (yo.nombre || '') + '. A partir de ahora entra por esta misma ' +
               'pagina con tu correo: el enlace que te mando Eric ya no hace falta.');
    }
    /* NO SE GUARDA NADA EN EL NAVEGADOR. Ni el token ni quien eres. Se vuelve a entrar y se
       vuelve a preguntar: es un toque mas y a cambio no queda nada en un movil que se puede
       perder o prestar. */
    /* Si venia pidiendo una pantalla (#agenda, un favorito, una recarga), se abre esa y no el
       menu: el sitio al que ibas no se pierde por haber tenido que entrar. */
    /* AQUI SE SALTABA A LA TORRE, Y YA NO (20-12-2026). Lo pidio Eric el 14-12 -"la torre primero
       si hay donde elegir"- y el 20-12 pidio lo contrario, que es lo que manda:
         *"quiero que la pagina principal de la app cuando entra sea el orbe con el que hablo, no
          el panel de las 8 empresas... porque a traves de hablar con el me ira abriendo las
          pantallas que le diga, lo pendiente, etc"*.
       No es un capricho de colocacion: cambia para que sirve la primera pantalla. Antes era "elige
       empresa"; ahora es "habla y pide lo que quieras", y la torre es uno de los sitios a los que
       se puede pedir ir. Por eso no se queda arriba: se queda como una ficha mas, que ya lo era.
       EL SALTO NO SE SUSTITUYE POR OTRO: se quita y punto, y entonces `alHash()` abre la portada
       de dentro, que desde el 13-12 ya monta el orbe arriba (llenaJarvis en #inicioJarvis) y las
       fichas debajo. El codigo de la torre no se toca: sigue entero en #torre.
       Un enlace guardado (#agenda, #torre) sigue mandando, como antes: para eso se escribio. */
    alHash();
  });
}

function salir() {
  TOKEN = '';
  YO = null;
  try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e) {}
  /* Se va al menu antes de recargar para que, si la recarga tarda, no se quede a la vista la
     pantalla con los datos de quien acaba de salir. */
  if (location.hash) location.hash = '';
  location.reload();
}

function arranca() {
  if (!monta()) return;
  /* Lo primero de todo: antes de que el router mire el # y antes de pintar nada. */
  cogeLaInvitacion();
  $('salir').onclick = salir;
  $('salir2').onclick = salir;
  $('volverPantalla').onclick = function () { location.hash = ''; };
  /* VOLVER AL INICIO: a EYGHT World, que es donde esta la torre con las ocho. Se entra en la
     holding igual que en cualquier otra casa, con `entraEnLaEmpresa`, para no tener dos caminos
     distintos que dejen la cabecera y el sello diciendo cosas diferentes. */
  $('aCasa').onclick = function () {
    var casa = laHolding();
    if (casa) entraEnLaEmpresa(casa);
  };
  window.addEventListener('hashchange', alHash);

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

/* ------------------------------------------------ ¿ESTOY VIEJA? (20-12-2026, noche)
 *
 * EL CASO REAL. Eric colgo una captura: *"sigue viendose asi"*. El servidor ya servia lo nuevo
 * -comprobado- y su pantalla enseñaba la portada de tres horas antes, entera y sin un solo error.
 * No era fallo suyo ni mio: el HTML no puede llevar huella (es la pagina), GitHub Pages lo sirve
 * con caché, y esa portada vieja pide el `puerta.js` viejo, que tambien esta guardado. Todo
 * encaja y no se nota. Desde fuera es indistinguible de que yo lo haya hecho mal.
 *
 * COMO SE SABE. `publicar_web.js` deja un `version.json` sin huella con la huella real de
 * `puerta.js`. Aqui se compara con la que lleva pegada el archivo que ESTA corriendo, que se lee
 * de su propia direccion: no hace falta escribirla dentro, y asi no hay pescadilla mordiendose
 * la cola.
 *
 * LAS TRES CAUTELAS, porque una recarga automatica mal hecha es peor que la caché:
 *   1. UNA SOLA VEZ, Y LA MARCA VA EN LA PROPIA DIRECCION. La recarga añade `?nuevo=<huella>`;
 *      si al arrancar la direccion ya lo trae, es que esta es la segunda vuelta y NO se recarga
 *      otra vez -el servidor podria estar a medio desplegar-. La pagina se queda como esta y se
 *      vera bien a la siguiente. Un bucle de recargas deja la aplicacion inservible, que es mucho
 *      peor que ver algo viejo un rato.
 *      EL PRIMER INTENTO USABA `sessionStorage` Y LO PARO `prueba_accesos.js`: esa prueba vigila
 *      que la puerta no guarde NADA en el aparato, porque ahi es donde se acaba guardando el
 *      token sin querer. Tenia razon aunque lo mio fuera inocente, asi que se quito; la regla no
 *      se afloja para que pase lo mio. Y ha salido mejor: la direccion no necesita permiso, no
 *      falla en una ventana privada y se ve a simple vista en la barra.
 *   2. SI ALGO FALLA, NO SE HACE NADA. Sin internet, con `version.json` que no llega o que no es
 *      JSON, se sigue como siempre. Esto es una mejora, no un requisito para entrar.
 *   3. NO SE TOCA SI NO HAY HUELLA que comparar (abierto desde el ordenador, sin publicar).
 *
 * LA RECARGA CAMBIA LA DIRECCION a proposito (`?nuevo=<huella>`): un `location.reload()` puede
 * volver a servir el mismo HTML guardado y no habria servido de nada. */
/* Se devuelve la direccion ENTERA del script, no solo la huella: de ella salen las dos cosas que
   hacen falta, la huella y donde esta `version.json`. */
function miScript() {
  var yo = document.currentScript;
  if (yo && /puerta\.js/.test(yo.src || '')) return yo.src;
  var todos = document.getElementsByTagName('script');
  for (var i = 0; i < todos.length; i++) {
    if (/puerta\.js/.test(todos[i].src || '')) return todos[i].src;
  }
  return '';
}

function miroSiEstoyVieja() {
  var dir = miScript();
  var m = /[?&]v=([0-9a-f]+)/.exec(dir);
  var mia = m ? m[1] : '';
  if (!mia) return;                                   // sin huella no hay nada que comparar
  /* LA DIRECCION SE SACA DEL SCRIPT Y NO DE LA PAGINA, y esto importa: las portadas viven en
     `/eyght/`, `/ktorce/`..., pero `jarvis_voz.html` esta en la raiz. Un `../version.json`
     relativo a la pagina apuntaria a sitios distintos segun desde donde se abriera, y desde la
     raiz se saldria del proyecto. El script siempre esta en `/puerta/puerta.js`, asi que desde
     el la cuenta sale igual se abra por donde se abra. */
  var carpeta = dir.split('?')[0].replace(/\/puerta\/puerta\.js$/, '');
  if (carpeta === dir.split('?')[0]) return;          // no esta donde creo: mejor no tocar nada

  /* LA MARCA SE LEE Y SE BORRA EN EL ACTO, y esto ultimo no es limpieza: es lo que impide que el
     agujero vuelva por la puerta de atras. Si `?nuevo=` se quedara pegada, la pestaña que Eric
     deja abierta todo el dia -o un enlace que guarde o mande- la llevaria para siempre, y en la
     siguiente publicacion la pagina leeria la marca, creeria que viene de una recarga, no
     preguntaria y le serviria la portada vieja OTRA VEZ. El mismo fallo que esto viene a tapar,
     pero ya en silencio y sin forma de notarlo. Lo levanto el topo y tenia razon.
     Se borra con `replaceState` -no `pushState`- para no dejar un paso de mas en el boton de
     atras; donde no exista, se sigue igual y lo unico que pasa es que la marca se queda. */
  var vengoDeUnaRecarga = /[?&]nuevo=/.test(location.search || '');
  if (vengoDeUnaRecarga) {
    try {
      if (history && history.replaceState) {
        var limpia = (location.search || '').replace(/([?&])nuevo=[^&]*&?/, '$1').replace(/[?&]$/, '');
        history.replaceState(null, '', location.pathname + limpia + (location.hash || ''));
      }
    } catch (e) {}
    return;                                           // y no se insiste: una recarga y basta
  }

  var pet = new XMLHttpRequest();
  pet.open('GET', carpeta + '/version.json?t=' + Date.now(), true);
  pet.onload = function () {
    var dice;
    try { dice = JSON.parse(pet.responseText); } catch (e) { return; }
    if (!dice || !dice.puerta || dice.puerta === mia) return;
    /* SE VUELVE AL MISMO SITIO, no a la portada. Si la pagina vieja estaba abierta en una vista
       (`#jarvis`, `#obras`...), mandarla a la portada seria sacar a alguien de donde estaba sin
       avisarle. Por eso se conserva el `#`, y tambien lo que ya hubiera en la direccion: hoy no
       hay nada mas, pero lo que se añada mañana se conservaria solo. */
    var antes = (location.search || '').replace(/^\?/, '');
    location.replace(location.pathname + '?' + (antes ? antes + '&' : '') +
                     'nuevo=' + dice.puerta + (location.hash || ''));
  };
  pet.onerror = function () {};                       // sin internet no pasa nada
  try { pet.send(); } catch (e) {}
}

/* El boton de Google se carga aparte y puede tardar o no llegar. Se espera a que cargue la pagina
   y se arranca; si Google no esta, se dice y no se queda la pantalla en blanco. */
window.addEventListener('load', function () { setTimeout(arranca, 0); miroSiEstoyVieja(); });
