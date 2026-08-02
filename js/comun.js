// Script comun a todas las paginas: mantiene el menu de navegacion pegado
// a la parte de arriba de la pantalla por mucho que se baje la pagina.
//
// Se trabaja siempre sobre la cabecera y no sobre el nav, porque un elemento
// pegado (sticky) solo puede moverse dentro de su elemento padre: si se pega
// el nav dentro de una cabecera de su misma altura, no tiene sitio donde
// quedarse y se va con la pagina.

(function () {
    'use strict';

    const cabecera = document.querySelector('header');
    const menu = document.querySelector('.menu_nav_class');
    if (!cabecera || !menu) return;

    // separador que ocupa el hueco de la cabecera cuando esta deja el flujo
    let espaciador = null;

    // guarda la altura real de la cabecera para que los enlaces internos
    // (#seccion) no dejen el titulo escondido por debajo del menu
    function medirCabecera() {
        const alto = cabecera.offsetHeight;
        document.documentElement.style.setProperty('--alto_menu', alto + 'px');
        if (espaciador) espaciador.style.height = alto + 'px';
    }

    // position: sticky deja de funcionar si algun elemento padre recorta el contenido
    function padreRompeSticky() {
        let padre = cabecera.parentElement;
        while (padre && padre !== document.documentElement) {
            const estilo = window.getComputedStyle(padre);
            if (estilo.overflow !== 'visible' ||
                estilo.overflowX !== 'visible' ||
                estilo.overflowY !== 'visible') {
                return true;
            }
            padre = padre.parentElement;
        }
        return false;
    }

    // el navegador soporta sticky y ademas nada lo esta estorbando
    function stickyDisponible() {
        return window.CSS &&
            window.CSS.supports &&
            window.CSS.supports('position', 'sticky') &&
            !padreRompeSticky();
    }

    // plan b: la cabecera se fija con position fixed y se reserva su hueco
    function fijarCabecera() {
        espaciador = document.createElement('div');
        espaciador.className = 'menu_espaciador';
        cabecera.parentNode.insertBefore(espaciador, cabecera.nextSibling);
        cabecera.classList.add('menu_fija');
    }

    // sombra bajo el menu solo cuando ya se ha bajado un poco la pagina
    function marcarDesplazamiento() {
        cabecera.classList.toggle('menu_desplazado', window.scrollY > 8);
    }

    if (!stickyDisponible()) fijarCabecera();

    medirCabecera();
    marcarDesplazamiento();

    // agrupa los avisos de scroll para no repetir el mismo trabajo en cada pixel
    let pendiente = false;
    window.addEventListener('scroll', function () {
        if (pendiente) return;
        pendiente = true;
        window.requestAnimationFrame(function () {
            pendiente = false;
            marcarDesplazamiento();
        });
    }, { passive: true });

    // al cambiar el ancho el menu puede pasar a dos lineas y cambiar de altura
    window.addEventListener('resize', medirCabecera);

    // las imagenes o las fuentes pueden cambiar la altura al terminar de cargar
    window.addEventListener('load', medirCabecera);

})();
