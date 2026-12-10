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

  /* LO QUE FALTA, Y LO TIENE QUE HACER ERIC (yo no puedo entrar en su cuenta de Google).
   * La guia entera, con la decision de Interno o Externo, esta en
   * Automatizacion/pendiente_de_permisos/LEEME.md. En corto:
   *
   *   1. console.cloud.google.com  ->  su proyecto  ->  "Credenciales"
   *   2. Crear credenciales  ->  "ID de cliente de OAuth"  ->  tipo "Aplicacion web"
   *   3. En "Origenes autorizados de JavaScript" poner la direccion donde viva esta pagina:
   *        https://ericalcaraz-ai.github.io
   *      (y para probar en el ordenador, tambien  http://localhost:8788 )
   *      OJO: se autoriza el ORIGEN, no la carpeta. Con uno vale para TODAS las portadas
   *      (/eyght/, /ktorce/ y las que vengan). No hay que tocar nada al nacer una empresa.
   *   4. Copiar el ID que da (acaba en .apps.googleusercontent.com) y pegarlo aqui abajo.
   *   5. El MISMO ID, en el proyecto del portal: Apps Script -> Configuracion del proyecto ->
   *      Propiedades del script -> ID_CLIENTE_GOOGLE.
   *
   * Mientras esto este vacio la puerta NO se abre y lo dice. Es lo correcto: un portero sin
   * instrucciones deja la puerta cerrada, no abierta. */
  ID_CLIENTE: '',

  /* El portal del empleado, que es quien comprueba quien entra. Este es su despliegue de hoy. */
  PORTAL: 'https://script.google.com/macros/s/' +
          'AKfycbym_RlXORBGsCOsu38lXVE8pI6QMJ6d54_Ufps2rp0_ehMqMWylyjyMVbMpRlQ6fYqg/exec'
};
