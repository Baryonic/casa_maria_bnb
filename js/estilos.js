// Selector de estilos (fase de pruebas): un boton junto al de WhatsApp que va
// pasando de un estilo de la web al siguiente, para que la propietaria elija.
//
// - Se carga en el <head> SIN defer: pone el estilo antes de pintar la pagina,
//   asi no se ve un parpadeo del estilo anterior.
// - Cada estilo es una entrada de ESTILOS y su css va detras del selector
//   html[data-estilo="..."]. "soft-green" es css/style.css tal cual.
// - El estilo elegido se guarda en este navegador y vale para todas las paginas.
// - Para enviar un enlace con un estilo ya puesto: index.html?estilo=counter-smells
//
// En la web de verdad (casamariaairport.com) no hay boton ni eleccion: siempre el estilo
// de POR_DEFECTO. El boton solo sale en las pruebas (GitHub Pages, este ordenador...).
// Asi el archivo es el mismo en las dos ramas y no hay nada que cambiar al publicar.
//
// Para añadir otro estilo: una linea mas en ESTILOS y su hoja de css.
// Cuando haya uno elegido: borrar este archivo, sus <script> y los css que sobren.

(function () {
    'use strict';

    const ESTILOS = [
        { id: 'soft-green', nombre: 'soft-green', barra: '#2e6a4f' },
        { id: 'counter-smells', nombre: 'counter smells', barra: '#ffffff' },
        // counter smells + boton de cristal en la galeria (css/staging_style.css, js/vidrio.js)
        { id: 'staging-style', nombre: 'staging-style', barra: '#ffffff' }
    ];
    const CLAVE = 'casa_maria_estilo';
    const POR_DEFECTO = 'staging-style';   // el de la web de verdad y el primero que sale en las pruebas
    const produccion = /(^|\.)casamariaairport\.com$/.test(window.location.hostname);
    const raiz = document.documentElement;
    const ingles = raiz.lang === 'en';

    function posicion(id) {
        return ESTILOS.findIndex(function (e) { return e.id === id; });
    }

    // el almacenamiento puede estar bloqueado (navegacion privada): se sigue sin el
    function leer() {
        try { return window.localStorage.getItem(CLAVE); } catch (e) { return null; }
    }

    function guardar(id) {
        try { window.localStorage.setItem(CLAVE, id); } catch (e) { /* sin guardar */ }
    }

    let actual = 0;

    function aplicar(i) {
        actual = i;
        raiz.setAttribute('data-estilo', ESTILOS[i].id);
        const barra = document.querySelector('meta[name="theme-color"]');
        if (barra) barra.setAttribute('content', ESTILOS[i].barra);
    }

    if (produccion) {
        aplicar(posicion(POR_DEFECTO));
        return;
    }

    // manda el enlace (?estilo=...), despues lo guardado y si no POR_DEFECTO
    const pedido = posicion(new URLSearchParams(window.location.search).get('estilo'));
    if (pedido >= 0) guardar(ESTILOS[pedido].id);
    const guardado = posicion(leer());
    aplicar(pedido >= 0 ? pedido : (guardado >= 0 ? guardado : posicion(POR_DEFECTO)));

    document.addEventListener('DOMContentLoaded', function () {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'estilos_flotante';

        const titulo = document.createElement('span');
        titulo.className = 'estilos_titulo';
        titulo.textContent = ingles ? 'Styles' : 'Estilos';
        const nombre = document.createElement('span');
        nombre.className = 'estilos_nombre';
        // el lector de pantalla dice el estilo nuevo al cambiar
        nombre.setAttribute('aria-live', 'polite');
        boton.append(titulo, nombre);

        function rotular() {
            nombre.textContent = ESTILOS[actual].nombre + ' (' + (actual + 1) + '/' + ESTILOS.length + ')';
            boton.title = ingles ? 'Switch to the next style' : 'Cambiar al siguiente estilo';
        }

        boton.addEventListener('click', function () {
            aplicar((actual + 1) % ESTILOS.length);
            guardar(ESTILOS[actual].id);
            rotular();
            // el menu puede cambiar de altura: js/comun.js la vuelve a medir con este aviso
            window.dispatchEvent(new Event('resize'));
        });

        rotular();
        document.body.appendChild(boton);
    });
})();
