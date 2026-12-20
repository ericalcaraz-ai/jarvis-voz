/* sw.js · EL TROZO DE LA APP QUE SIGUE DESPIERTO CUANDO LA APP ESTA CERRADA (20-12-2026)
 *
 * PARA QUE. Eric: *"veo antes las notificaciones de la app, y ahi lo mirare todo"*. Sin este
 * archivo no hay aviso posible: el navegador solo despierta a un service worker, nunca a la
 * pagina. Se busco antes de escribirlo y no habia ninguno en todo el proyecto.
 *
 * LO QUE HACE, Y NADA MAS. Escucha el empujon y pinta la notificacion. NO guarda nada, NO toca la
 * hoja, NO cachea la app y NO sabe quien eres. Es a proposito: un service worker que cachea es un
 * service worker que un dia te sirve una version vieja de la app y nadie entiende por que.
 *
 * POR QUE LA FRASE ES SIEMPRE LA MISMA. El empujon viene VACIO. Meter texto dentro obliga a
 * cifrarlo (ECDH + HKDF + AES-128-GCM), que es mucho mas codigo y una cosa mas que puede romperse
 * en silencio. Asi que aqui va una frase fija y el detalle esta a un toque, dentro de la app.
 * El dia que se quiera que diga quien pide y cuantos dias, el trabajo es ese cifrado, no este
 * archivo. Y OJO: aqui NO se escribe el nombre de nadie, ni de ejemplo. Este archivo se sirve en
 * internet y lo lee cualquiera; el 20-12-2026 habia un nombre real en este mismo renglon y lo cazo
 * `prueba_puerta_publicada.js` despues de colgarlo. Un ejemplo no es inofensivo si es un nombre.
 *
 * `event.waitUntil` NO SOBRA: sin el, el navegador puede dormir el worker antes de que la
 * notificacion llegue a pintarse, y el aviso se pierde sin error ninguno.
 */

/* LA FRASE YA NO HABLA DE VACACIONES (21-12-2026). Eric: *"con vacaciones solo no, que me avise
   cuando haya una notificacion de cualquier cosa que requiera mi contestacion o mi revision
   urgente o inmediata"*. Desde hoy el aviso tambien salta por los documentos de la mesa y por
   las tareas urgentes o vencidas (el vigia, en `avisos_app.js`), asi que decir "alguien ha
   pedido vacaciones" seria MENTIR en dos de cada tres avisos. Y un aviso que miente una vez ya
   no se cree ninguna.
   Como el empujon viaja vacio, aqui no se puede saber de que es: la frase tiene que valer para
   las tres cosas sin prometer ninguna. */
var QUE_DICE  = 'Tienes algo esperando';
var EL_DETALLE = 'Hay algo que necesita tu respuesta. Toca para verlo.';
var LA_APP    = './';

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

self.addEventListener('push', function (e) {
  /* `tag` hace que dos avisos seguidos no dejen dos notificaciones apiladas: la segunda sustituye
     a la primera. Si han pedido vacaciones dos personas, lo que importa es que mire, no contar. */
  e.waitUntil(self.registration.showNotification(QUE_DICE, {
    body: EL_DETALLE,
    /* EL ICONO DE EYGHT, el mismo que el de `manifest.json`, y comprobado que existe en la
       carpeta que se cuelga. `icono-192.png` a secas TAMBIEN existe, pero es de otra cosa: el
       aviso habria salido con la cara equivocada y nadie lo habria llamado un fallo. */
    icon: '../icono-eyght-192.png',
    badge: '../icono-eyght-192.png',
    tag: 'ktorce-espera',
    renotify: true,
    data: { abrir: LA_APP },
  }));
});

/* Al tocar la notificacion: si la app ya estaba abierta en alguna pestaña, se trae esa en vez de
   abrir otra. Abrir una segunda copia de la app es justo lo que molesta de estas cosas. */
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var destino = (e.notification.data && e.notification.data.abrir) || LA_APP;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (abiertas) {
      for (var i = 0; i < abiertas.length; i++) {
        if (abiertas[i].url.indexOf('/eyght/') > -1 && 'focus' in abiertas[i]) {
          return abiertas[i].focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(destino);
    })
  );
});
