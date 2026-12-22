// Galeria: hero desplazable en horizontal, mosaico con carga diferida y visor a pantalla completa

(function () {
    'use strict';

    // ruta de las fotos vista desde la pagina: la pone el html en data-ruta del mosaico
    // ("../images/" en /views, "../../images/" en /en/views)
    const mosaicoDatos = document.getElementById('mosaico');
    const RUTA = (mosaicoDatos && mosaicoDatos.dataset.ruta) || '../images/';
    const PRIMERA_MOSAICO = 8;   // foto01 - foto07 ya estan en el hero
    const ULTIMA_MOSAICO = 51;   // subir este numero al añadir fotos nuevas a /images
    // (cada foto nueva necesita tambien fotoNN.webp y fotoNN-480.webp a su lado)
    // version grande (fotoNN-2x.webp, el doble de ancha) para el visor y el hero: la tienen todas menos estas,
    // que al ampliarlas perdian la textura real (toallas, mimbre, colcha, setos)
    const SIN_GRANDE = [16, 19, 20, 28, 29, 41, 44, 48, 51];
    // fotos en vertical (512 x 768); el resto son apaisadas (1024 de ancho)
    const VERTICALES = [4, 5, 17, 19, 20, 32, 36, 41, 43, 45, 46, 48, 51];

    // textos que ve el usuario, en el idioma de la pagina (<html lang="...">)
    const TEXTOS = {
        es: {
            foto: 'Casa María Airport B&B, fotografía ',
            de: ' de ',
            verFoto: 'Ver foto ',
            ampliar: 'Ampliar fotografía '
        },
        en: {
            foto: 'Casa María Airport B&B, photo ',
            de: ' of ',
            verFoto: 'Show photo ',
            ampliar: 'Enlarge photo '
        }
    };
    const IDIOMA = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
    const T = TEXTOS[IDIOMA] || TEXTOS.es;

    // el navegador respeta la preferencia del sistema de reducir animaciones
    const SIN_ANIMACION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // devuelve la ruta de una foto a partir de su numero: 8 -> ../images/foto08.jpg
    // (extension '.webp' o '-480.webp' para las versiones WebP)
    function rutaFoto(numero, extension) {
        return RUTA + 'foto' + String(numero).padStart(2, '0') + (extension || '.jpg');
    }

    // mueve una pista con scroll horizontal hasta la posicion indicada
    function irAPosicion(pista, indice, animar) {
        pista.scrollTo({
            left: indice * pista.clientWidth,
            behavior: (animar && !SIN_ANIMACION) ? 'smooth' : 'auto'
        });
    }

    // calcula que foto se esta viendo a partir de cuanto se ha desplazado la pista
    function indiceVisible(pista) {
        if (pista.clientWidth === 0) return 0;
        return Math.round(pista.scrollLeft / pista.clientWidth);
    }

    // agrupa los avisos de scroll para no repetir el mismo trabajo en cada pixel
    function alDesplazar(pista, funcion) {
        let pendiente = false;
        pista.addEventListener('scroll', function () {
            if (pendiente) return;
            pendiente = true;
            window.requestAnimationFrame(function () {
                pendiente = false;
                funcion();
            });
        });
    }


    /* ------------------------------------------------------------------
       VISOR (lightbox): una pista horizontal con una imagen por pantalla
       ------------------------------------------------------------------ */

    const visor = document.getElementById('visor');
    const visorPista = document.getElementById('visor_pista');
    const visorContador = document.getElementById('visor_contador');
    const visorPrev = document.getElementById('visor_prev');
    const visorNext = document.getElementById('visor_next');
    const visorCerrar = document.getElementById('visor_cerrar');

    let visorFotos = [];      // rutas de las fotos que se estan viendo
    let visorIndice = 0;      // foto que se ve ahora mismo
    let visorAbierto = false;
    let elementoPrevio = null; // boton desde el que se abrio, para devolver el foco al cerrar

    // da al visor la foto normal y la grande en WebP: el navegador elige segun la pantalla
    // (si no admite WebP usa el JPG del <img>)
    function ponerWebp(fuente, ruta) {
        const numero = Number((ruta.match(/foto(\d+)\.jpg$/) || [])[1]);
        if (!numero) return;
        const vertical = VERTICALES.includes(numero);
        const ancho = vertical ? 512 : 1024;
        let lista = rutaFoto(numero, '.webp') + ' ' + ancho + 'w';
        // en un movil en vertical la normal ya llena la pantalla: la grande solo gastaria datos
        const movil = window.matchMedia('(max-width: 700px)').matches;
        if (!movil && !SIN_GRANDE.includes(numero)) lista += ', ' + rutaFoto(numero, '-2x.webp') + ' ' + (ancho * 2) + 'w';
        // la foto cabe entera: la limita el ancho o el alto de la pantalla
        fuente.sizes = vertical ? 'min(100vw, 67vh)' : 'min(100vw, 150vh)';
        fuente.srcset = lista;
    }

    // solo se pide al servidor la foto actual y las dos de cada lado
    function cargarCercanas() {
        const laminas = visorPista.children;
        for (let i = 0; i < laminas.length; i++) {
            const imagen = laminas[i].querySelector('img');
            if (!imagen.getAttribute('src') && Math.abs(i - visorIndice) <= 2) {
                ponerWebp(laminas[i].querySelector('source'), imagen.dataset.src);
                imagen.src = imagen.dataset.src;
            }
        }
    }

    // refresca el contador y el estado de los botones
    function actualizarVisor() {
        visorContador.textContent = (visorIndice + 1) + ' / ' + visorFotos.length;
        visorPrev.disabled = (visorIndice === 0);
        visorNext.disabled = (visorIndice === visorFotos.length - 1);
        cargarCercanas();
    }

    // abre el visor con una lista de fotos, empezando por la que se ha pulsado
    function abrirVisor(fotos, indice, origen) {
        visorFotos = fotos;
        visorIndice = indice;
        visorAbierto = true;
        elementoPrevio = origen || null;

        // se crean las laminas vacias, las imagenes se piden en cargarCercanas()
        visorPista.textContent = '';
        fotos.forEach(function (ruta, i) {
            const lamina = document.createElement('div');
            lamina.className = 'visor_slide';

            const imagen = document.createElement('img');
            imagen.dataset.src = ruta;
            imagen.alt = T.foto + (i + 1) + T.de + fotos.length;
            const marco = document.createElement('picture');
            const fuente = document.createElement('source');
            fuente.type = 'image/webp';
            marco.appendChild(fuente);
            marco.appendChild(imagen);
            lamina.appendChild(marco);

            visorPista.appendChild(lamina);
        });

        visor.hidden = false;
        document.body.classList.add('sin_scroll');

        // hay que esperar a que el navegador pinte la pista para poder desplazarla
        window.requestAnimationFrame(function () {
            irAPosicion(visorPista, visorIndice, false);
            actualizarVisor();
            visorCerrar.focus();
        });
    }

    function cerrarVisor() {
        if (!visorAbierto) return;
        visorAbierto = false;
        visor.hidden = true;
        visorPista.textContent = '';
        document.body.classList.remove('sin_scroll');
        if (elementoPrevio) elementoPrevio.focus();
    }

    // salta a una foto concreta del visor
    function moverVisor(nuevoIndice) {
        if (nuevoIndice < 0 || nuevoIndice >= visorFotos.length) return;
        visorIndice = nuevoIndice;
        irAPosicion(visorPista, visorIndice, true);
        actualizarVisor();
    }

    visorPrev.addEventListener('click', function () { moverVisor(visorIndice - 1); });
    visorNext.addEventListener('click', function () { moverVisor(visorIndice + 1); });
    visorCerrar.addEventListener('click', cerrarVisor);

    // pulsar el fondo (fuera de la foto) tambien cierra el visor
    visorPista.addEventListener('click', function (evento) {
        if (evento.target.tagName !== 'IMG') cerrarVisor();
    });

    // al arrastrar o deslizar la pista se actualiza el indice
    alDesplazar(visorPista, function () {
        if (!visorAbierto) return;
        const visible = indiceVisible(visorPista);
        if (visible !== visorIndice) {
            visorIndice = visible;
            actualizarVisor();
        }
    });

    // si cambia el tamaño de la ventana la pista se recoloca en la foto actual
    window.addEventListener('resize', function () {
        if (visorAbierto) irAPosicion(visorPista, visorIndice, false);
    });

    // teclado: flechas para pasar fotos, escape para salir y tabulador atrapado dentro del visor
    document.addEventListener('keydown', function (evento) {
        if (!visorAbierto) return;

        if (evento.key === 'Escape') {
            cerrarVisor();
        } else if (evento.key === 'ArrowRight') {
            evento.preventDefault();
            moverVisor(visorIndice + 1);
        } else if (evento.key === 'ArrowLeft') {
            evento.preventDefault();
            moverVisor(visorIndice - 1);
        } else if (evento.key === 'Home') {
            evento.preventDefault();
            moverVisor(0);
        } else if (evento.key === 'End') {
            evento.preventDefault();
            moverVisor(visorFotos.length - 1);
        } else if (evento.key === 'Tab') {
            // el foco no debe salir del visor mientras esta abierto
            const botones = [visorCerrar, visorPrev, visorNext].filter(function (b) { return !b.disabled; });
            const posicion = botones.indexOf(document.activeElement);
            evento.preventDefault();
            const salto = evento.shiftKey ? -1 : 1;
            botones[(posicion + salto + botones.length) % botones.length].focus();
        }
    });


    /* ------------------------------------------------------------------
       SECCION 1: hero con 7 fotos (solo la primera se pide al abrir)
       ------------------------------------------------------------------ */

    const heroPista = document.getElementById('hero_pista');
    const heroPrev = document.getElementById('hero_prev');
    const heroNext = document.getElementById('hero_next');
    const heroPuntos = document.getElementById('hero_puntos');

    if (heroPista) {
        const heroImagenes = Array.prototype.slice.call(heroPista.querySelectorAll('img'));
        const heroFotos = heroImagenes.map(function (imagen) { return imagen.getAttribute('src'); });
        let heroIndice = 0;

        function actualizarHero() {
            heroPrev.disabled = (heroIndice === 0);
            heroNext.disabled = (heroIndice === heroFotos.length - 1);
            const puntos = heroPuntos.children;
            for (let i = 0; i < puntos.length; i++) {
                puntos[i].classList.toggle('activo', i === heroIndice);
                puntos[i].setAttribute('aria-current', i === heroIndice ? 'true' : 'false');
            }
        }

        function moverHero(nuevoIndice) {
            if (nuevoIndice < 0 || nuevoIndice >= heroFotos.length) return;
            heroIndice = nuevoIndice;
            irAPosicion(heroPista, heroIndice, true);
            actualizarHero();
        }

        // un punto por foto para saber donde estamos y poder saltar
        heroFotos.forEach(function (ruta, i) {
            const punto = document.createElement('button');
            punto.type = 'button';
            punto.className = 'hero_punto';
            punto.setAttribute('aria-label', T.verFoto + (i + 1));
            punto.addEventListener('click', function () { moverHero(i); });
            heroPuntos.appendChild(punto);
        });

        heroPrev.addEventListener('click', function () { moverHero(heroIndice - 1); });
        heroNext.addEventListener('click', function () { moverHero(heroIndice + 1); });

        // deslizar con el dedo o con el raton tambien mueve los puntos
        alDesplazar(heroPista, function () {
            const visible = indiceVisible(heroPista);
            if (visible !== heroIndice) {
                heroIndice = visible;
                actualizarHero();
            }
        });

        // con la pista enfocada las flechas del teclado pasan las fotos
        heroPista.addEventListener('keydown', function (evento) {
            if (evento.key === 'ArrowRight') {
                evento.preventDefault();
                moverHero(heroIndice + 1);
            } else if (evento.key === 'ArrowLeft') {
                evento.preventDefault();
                moverHero(heroIndice - 1);
            }
        });

        // al pulsar una foto del hero se abre el visor por esa misma foto
        heroImagenes.forEach(function (imagen, i) {
            imagen.addEventListener('click', function () {
                abrirVisor(heroFotos, i, heroPista);
            });
        });

        window.addEventListener('resize', function () {
            irAPosicion(heroPista, heroIndice, false);
        });

        actualizarHero();
    }


    /* ------------------------------------------------------------------
       SECCION 2: mosaico con el resto de fotos
       ------------------------------------------------------------------ */

    const mosaico = document.getElementById('mosaico');

    if (mosaico) {
        // cada pieza es un boton para que funcione con raton, teclado y lectores de pantalla
        // dentro lleva <picture>: WebP pequeño (480 px) o grande segun la pantalla, y el JPG
        // de reserva para los navegadores sin WebP. El visor usa ademas la version grande.
        function crearPieza(numero) {
            const ruta = rutaFoto(numero);
            const pieza = document.createElement('button');
            pieza.type = 'button';
            pieza.className = 'mosaico_pieza';
            pieza.dataset.src = ruta;
            pieza.setAttribute('aria-label', T.ampliar + numero);

            const marco = document.createElement('picture');
            const fuente = document.createElement('source');
            fuente.type = 'image/webp';
            // el ancho real (1024 o 512) da igual aqui: el navegador solo compara
            // 480w con lo que necesita y, si no le basta, pide la grande
            fuente.srcset = rutaFoto(numero, '-480.webp') + ' 480w, ' + rutaFoto(numero, '.webp') + ' 1024w';
            fuente.sizes = '(min-width: 1180px) 310px, (min-width: 880px) 33vw, 50vw';
            marco.appendChild(fuente);

            const imagen = document.createElement('img');
            imagen.alt = T.foto + numero;
            // carga diferida nativa: el navegador solo pide la foto al acercarse a la pantalla
            // (loading va antes que src para que la foto no se pida de inmediato)
            imagen.loading = 'lazy';
            imagen.decoding = 'async';
            imagen.src = ruta;

            // hasta que llega la foto la pieza reserva un hueco 3:2 para no dar saltos
            imagen.addEventListener('load', function () {
                if (imagen.naturalWidth && imagen.naturalHeight) {
                    pieza.style.aspectRatio = imagen.naturalWidth + ' / ' + imagen.naturalHeight;
                }
                pieza.classList.add('cargada');
            });

            // si un numero de foto no existe se quita la pieza en lugar de dejar un hueco roto
            imagen.addEventListener('error', function () {
                pieza.remove();
            });

            marco.appendChild(imagen);
            pieza.appendChild(marco);
            return pieza;
        }

        for (let numero = PRIMERA_MOSAICO; numero <= ULTIMA_MOSAICO; numero++) {
            mosaico.appendChild(crearPieza(numero));
        }

        // la lista se lee del propio mosaico al pulsar, asi no cuentan las fotos que no existan
        mosaico.addEventListener('click', function (evento) {
            const pieza = evento.target.closest('.mosaico_pieza');
            if (!pieza) return;

            const piezas = Array.prototype.slice.call(mosaico.querySelectorAll('.mosaico_pieza'));
            const fotos = piezas.map(function (p) { return p.dataset.src; });
            abrirVisor(fotos, piezas.indexOf(pieza), pieza);
        });
    }

})();
