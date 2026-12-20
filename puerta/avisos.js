/* avisos.js · PONER Y QUITAR LOS AVISOS DEL MOVIL, desde la app (20-12-2026)
 *
 * PARA QUE. Eric: *"veo antes las notificaciones de la app, y ahi lo mirare todo"*. Esto es el
 * boton y lo que pasa al tocarlo.
 *
 * SON TRES ARCHIVOS Y NO UNO, Y NO ES REPARTIR LO MISMO: cada uno corre en un sitio distinto y
 * ninguno puede hacer el trabajo del otro. Se comprobo uno por uno antes de escribir este:
 *   · `E_portal/avisos_app.js` corre EN GOOGLE. Guarda las suscripciones en la hoja y manda el
 *     empujon firmado. No puede tocar la pantalla ni pedir permisos: no hay navegador alli.
 *   · `eyght/sw.js` es el service worker. Corre CON LA APP CERRADA y lo unico que hace es pintar
 *     la notificacion cuando llega el empujon. No puede pedir permiso ni hablar con el portal con
 *     el token de nadie.
 *   · ESTE corre EN LA PAGINA, con el usuario delante: pide el permiso, se suscribe y manda la
 *     suscripcion al portal. Es lo unico que puede hacerlo, porque el permiso del navegador solo
 *     se pide desde una pagina y a raiz de un toque.
 * Y no va dentro de `puerta.js` porque ese ya pasa de 150 KB y esto es una pieza entera y
 * separable. Se publica porque esta en la lista de `publicar_web.js`; si se mueve de carpeta, hay
 * que tocar esa lista o se queda sin colgar.
 *
 * EL PERMISO SE PIDE AL TOCAR EL BOTON, NUNCA AL ENTRAR. Dos razones y las dos importan: pedirlo
 * de golpe al abrir es lo que hace que la gente diga que no a todo, y ADEMAS Chrome castiga a
 * quien lo pide sin que el usuario haya tocado nada. Y un "no" del navegador NO SE PUEDE volver a
 * preguntar desde aqui: hay que ir a los ajustes del telefono. Por eso solo se pregunta cuando
 * alguien lo ha pedido a proposito.
 *
 * LO QUE NO HACE: no guarda nada en el movil, no sabe quien eres y no decide a quien se avisa.
 * Eso lo decide el servidor mirando el rol en el momento de mandar el aviso.
 */

var AV_SW = 'sw.js';          /* relativo a la carpeta de la app, o sea /eyght/sw.js */
var AV_CLAVE = null;          /* la clave publica del servidor, se pide una vez */

/* El navegador quiere la clave en bytes, no en texto. Y base64url no es base64: cambia dos letras
   y no lleva relleno, asi que hay que deshacer las dos cosas antes de `atob`. */
function avBytes(base64url) {
  var s = String(base64url).replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  var crudo = atob(s);
  var out = new Uint8Array(crudo.length);
  for (var i = 0; i < crudo.length; i++) out[i] = crudo.charCodeAt(i);
  return out;
}

/* ¿Puede este navegador dar avisos? En el iPhone solo si la app esta en la pantalla de inicio;
   aqui no se distingue el motivo, solo se mira si estan las piezas. */
function avSePuede() {
  return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
}

function avComoEsta() {
  if (!avSePuede()) return 'no_puede';
  if (Notification.permission === 'denied') return 'dijo_que_no';
  if (Notification.permission === 'granted') return 'permitido';
  return 'sin_preguntar';
}

/* ------------------------------------------------------------------ PONERLOS */

function avPonlos(cuando) {
  function acabo(ok, dilo) { if (typeof cuando === 'function') cuando(ok, dilo); }

  if (!avSePuede()) {
    acabo(false, 'Este navegador no sabe dar avisos. En el iPhone hay que añadir la app a la ' +
                 'pantalla de inicio primero.');
    return;
  }
  if (Notification.permission === 'denied') {
    acabo(false, 'Los avisos están bloqueados para esta página. Se quita en los ajustes del ' +
                 'móvil, en los permisos de esta web.');
    return;
  }

  /* El orden es: primero la clave del servidor, luego el permiso, luego la suscripcion. Si se
     pide el permiso antes de saber si el servidor tiene clave, se molesta a la gente para nada. */
  pide('avisos_clave', {}, function (r) {
    if (!r || !r.ok || !r.clave) {
      acabo(false, (r && r.dilo) || 'No he podido preparar los avisos.');
      return;
    }
    AV_CLAVE = r.clave;

    Notification.requestPermission().then(function (dijo) {
      if (dijo !== 'granted') {
        acabo(false, 'Sin permiso no puedo avisarte. Puedes dármelo cuando quieras.');
        return;
      }
      navigator.serviceWorker.register(AV_SW)
        .then(function (reg) { return navigator.serviceWorker.ready.then(function () { return reg; }); })
        .then(function (reg) {
          /* `userVisibleOnly` es obligatorio en Chrome: promete que cada empujon se vera. Es lo que
             impide usar esto para espiar por detras, y esta bien que sea obligatorio. */
          return reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: avBytes(AV_CLAVE),
          });
        })
        .then(function (sus) {
          pide('avisos_apuntar', { suscripcion: JSON.parse(JSON.stringify(sus)) }, function (r2) {
            acabo(!!(r2 && r2.ok), (r2 && r2.dilo) || 'No he podido apuntar este móvil.');
          });
        })
        .catch(function (e) {
          acabo(false, 'No he podido poner los avisos: ' + (e && e.message ? e.message : e));
        });
    });
  });
}

/* ------------------------------------------------------------------ QUITARLOS
 *
 * Se quitan en los DOS sitios: en el movil y en la hoja. Si solo se quitara en el movil, el
 * servidor seguiria empujando a un sitio muerto; si solo en la hoja, el movil se quedaria
 * suscrito y nadie sabria por que ya no suena.
 */
function avQuitalos(cuando) {
  function acabo(ok, dilo) { if (typeof cuando === 'function') cuando(ok, dilo); }
  if (!avSePuede()) { acabo(true, 'Aquí no había avisos.'); return; }

  navigator.serviceWorker.getRegistration(AV_SW).then(function (reg) {
    if (!reg) { acabo(true, 'Aquí no había avisos.'); return; }
    return reg.pushManager.getSubscription().then(function (sus) {
      var endpoint = sus ? sus.endpoint : '';
      function avisaAlServidor() {
        pide('avisos_quitar', { endpoint: endpoint }, function (r) {
          acabo(true, (r && r.dilo) || 'Este móvil ya no te avisará.');
        });
      }
      if (!sus) { avisaAlServidor(); return; }
      return sus.unsubscribe().then(avisaAlServidor, avisaAlServidor);
    });
  }).catch(function () { acabo(false, 'No he podido quitar los avisos.'); });
}

/* ------------------------------------------------------------------ SABER SI YA ESTAN
 *
 * Mira el movil, no la hoja: lo que importa para pintar el boton es si ESTE aparato esta suscrito.
 */
function avYaEstan(cuando) {
  if (!avSePuede() || Notification.permission !== 'granted') { cuando(false); return; }
  navigator.serviceWorker.getRegistration(AV_SW).then(function (reg) {
    if (!reg) { cuando(false); return; }
    reg.pushManager.getSubscription().then(function (s) { cuando(!!s); }, function () { cuando(false); });
  }).catch(function () { cuando(false); });
}
