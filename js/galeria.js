// Galeria: hero desplazable en horizontal, mosaico con carga diferida y visor a pantalla completa

(function () {
    'use strict';

    // ruta de las fotos vista desde /views y numeros de foto disponibles en /images
    const RUTA = '../images/';
    const PRIMERA_MOSAICO = 8;   // foto01 - foto07 ya estan en el hero
    const ULTIMA_MOSAICO = 51;   // subir este numero al añadir fotos nuevas a /images

    // el navegador respeta la preferencia del sistema de reducir animaciones
    const SIN_ANIMACION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // devuelve la ruta de una foto a partir de su numero: 8 -> ../images/foto08.jpg
    function rutaFoto(numero) {
        return RUTA + 'foto' + String(numero).padStart(2, '0') + '.jpg';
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

    // solo se pide al servidor la foto actual y las dos de cada lado
    function cargarCercanas() {
        const laminas = visorPista.children;
        for (let i = 0; i < laminas.length; i++) {
            const imagen = laminas[i].querySelector('img');
            if (!imagen.getAttribute('src') && Math.abs(i - visorIndice) <= 2) {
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
            imagen.alt = 'Casa María Airport B&B, fotografía ' + (i + 1) + ' de ' + fotos.length;
            lamina.appendChild(imagen);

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
       SECCION 1: hero con las 7 fotos precargadas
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
            punto.setAttribute('aria-label', 'Ver foto ' + (i + 1));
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
        function crearPieza(ruta, numero) {
            const pieza = document.createElement('button');
            pieza.type = 'button';
            pieza.className = 'mosaico_pieza';
            pieza.dataset.src = ruta;
            pieza.setAttribute('aria-label', 'Ampliar fotografía ' + numero);

            const imagen = document.createElement('img');
            imagen.src = ruta;
            imagen.alt = 'Casa María Airport B&B, fotografía ' + numero;
            // carga diferida nativa: el navegador solo pide la foto al acercarse a la pantalla
            imagen.loading = 'lazy';
            imagen.decoding = 'async';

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

            pieza.appendChild(imagen);
            return pieza;
        }

        for (let numero = PRIMERA_MOSAICO; numero <= ULTIMA_MOSAICO; numero++) {
            mosaico.appendChild(crearPieza(rutaFoto(numero), numero));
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
