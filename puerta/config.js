/* LOS DOS DATOS QUE NECESITA LA PUERTA  (7-12-2026)
 * =================================================
 *
 * UNO SOLO PARA TODAS LAS PORTADAS. Estaba en web/eyght/config.js y se movio aqui el dia que nacio
 * la de KTORCE: con un archivo por portada, el ID de Google habria que pegarlo ocho veces y el dia
 * que cambie se cambiaria en siete.
 *
 * Esto esta aparte de la pagina a proposito: son los dos unicos datos que cambian de un sitio a
 * otro. Si estuvieran dentro de la pagina, cambiarlos obligaria a tocar la pagina, y lo que se
 * toca se rompe.
 *
 * NINGUNO DE LOS DOS ES UN SECRETO, y conviene saberlo para no tratarlos como si lo fueran:
 *   - El ID de cliente de Google es PUBLICO por diseño: va a la vista en cualquier pagina que
 *     tenga "Entrar con Google". Lo que protege no es que este escondido, sino que Google solo lo
 *     acepta desde las direcciones que Eric autorice.
 *   - La direccion del portal tambien es publica, y por eso el portal comprueba el token antes de
 *     contestar nada.
 * O sea que esto puede estar en GitHub sin problema. Lo que NUNCA va aqui es una contraseña ni una
 * clave de API: esas van en Propiedades del script, que no se publican.
 */

window.CONFIG = {

  /* EL CARNET DE LA APLICACION ANTE GOOGLE. Lo creo Eric el 10-12-2026 en el proyecto
   * "KTORCE Jarvis" (ktorce-jarvis), dentro de la organizacion contractsweet.com, con el
   * tipo de usuario en INTERNO: solo entran cuentas de ese dominio. La guia entera, con la
   * decision y lo que arrastra, esta en Automatizacion/pendiente_de_permisos/LEEME.md.
   *
   * NO ES UN SECRETO y por eso puede estar aqui, en un repositorio publico: un ID de cliente
   * de OAuth va a la vista en cualquier web que tenga "Entrar con Google". Lo que protege la
   * puerta no es esconder esto, es que Google solo acepta el carnet desde los ORIGENES
   * autorizados, y que el portal comprueba CONTRA GOOGLE quien eres antes de contestar nada.
   * El secreto de cliente (client secret) es otra cosa y ESE no se pone nunca aqui.
   *
   * Origenes autorizados, puestos el 10-12-2026:
   *     https://ericalcaraz-ai.github.io    (la pagina colgada; la portada vive en
   *                                          /jarvis-voz/ktorce/, pero se autoriza el ORIGEN,
   *                                          no la carpeta, asi que vale para todas)
   *     http://localhost:8788               (para probar en el ordenador)
   *
   * LO QUE TODAVIA FALTA, Y ES DE ERIC: el MISMO ID en el proyecto del portal, en
   * Apps Script -> Configuracion del proyecto -> Propiedades del script ->
   * ID_CLIENTE_GOOGLE. Hasta que ese este puesto, la pagina manda el carnet pero el portal
   * no sabe contra que comprobarlo. */
  ID_CLIENTE: '350657468119-kgk5gconubjkjfa110i1v6g79q1qqjba.apps.googleusercontent.com',

  /* El portal del empleado, que es quien comprueba quien entra. Este es su despliegue de hoy. */
  PORTAL: 'https://script.google.com/macros/s/' +
          'AKfycbym_RlXORBGsCOsu38lXVE8pI6QMJ6d54_Ufps2rp0_ehMqMWylyjyMVbMpRlQ6fYqg/exec'
};
