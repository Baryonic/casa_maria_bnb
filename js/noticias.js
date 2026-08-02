// Carga las noticias desde /data/noticias.json y las muestra de una en una,
// se pasa a la anterior o a la siguiente con los botones, el teclado o deslizando

(function () {
    'use strict';

    const pista = document.getElementById('noticias_pista');
    const prev = document.getElementById('noticias_prev');
    const next = document.getElementById('noticias_next');
    const contador = document.getElementById('noticias_contador');

    // el navegador respeta la preferencia del sistema de reducir animaciones
    const SIN_ANIMACION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let total = 0;   // noticias que hay en la pista
    let indice = 0;  // noticia que se esta viendo ahora mismo

    // convierte una fecha dd/mm/aaaa en un objeto Date para poder ordenarlas
    function aFecha(texto) {
        const partes = texto.trim().split('/');
        return new Date(partes[2], partes[1] - 1, partes[0]);
    }

    // crea el bloque html de una noticia
    function crearNoticia(noticia) {
        const bloque = document.createElement('article');
        bloque.className = 'noticia';

        const titular = document.createElement('h3');
        titular.className = 'noticia_titulo';
        titular.textContent = noticia.titulo.trim();
        bloque.appendChild(titular);

        const fecha = document.createElement('p');
        fecha.className = 'noticia_fecha';
        fecha.textContent = noticia.fecha;
        bloque.appendChild(fecha);

        const resumen = document.createElement('p');
        resumen.className = 'noticia_resumen';
        resumen.textContent = noticia.resumen;
        bloque.appendChild(resumen);

        // hay noticias que todavia no tienen contenido ampliado
        if (noticia.contenido && noticia.contenido.trim().length > 1) {
            const contenido = document.createElement('p');
            contenido.className = 'noticia_contenido';
            contenido.textContent = noticia.contenido;
            bloque.appendChild(contenido);
        }

        return bloque;
    }

    // muestra un aviso ocupando la pista entera, sin botones ni contador
    function mostrarAviso(texto) {
        pista.textContent = '';
        const bloque = document.createElement('article');
        bloque.className = 'noticia';
        const parrafo = document.createElement('p');
        parrafo.className = 'noticia_resumen';
        parrafo.textContent = texto;
        bloque.appendChild(parrafo);
        pista.appendChild(bloque);

        total = 0;
        indice = 0;
        contador.textContent = '';
        prev.disabled = true;
        next.disabled = true;
    }

    // refresca el contador y apaga la flecha que ya no lleva a ninguna parte
    function actualizar() {
        contador.textContent = 'Noticia ' + (indice + 1) + ' de ' + total;
        prev.disabled = (indice === 0);
        next.disabled = (indice === total - 1);
    }

    // salta a una noticia concreta desplazando la pista
    function mover(nuevoIndice) {
        if (nuevoIndice < 0 || nuevoIndice >= total) return;
        indice = nuevoIndice;
        pista.scrollTo({
            left: indice * pista.clientWidth,
            behavior: SIN_ANIMACION ? 'auto' : 'smooth'
        });
        actualizar();
    }

    prev.addEventListener('click', function () { mover(indice - 1); });
    next.addEventListener('click', function () { mover(indice + 1); });

    // deslizar con el dedo o arrastrar la pista tambien cambia de noticia,
    // los avisos de scroll se agrupan para no repetir el trabajo en cada pixel
    let pendiente = false;
    pista.addEventListener('scroll', function () {
        if (pendiente || total === 0) return;
        pendiente = true;
        window.requestAnimationFrame(function () {
            pendiente = false;
            if (pista.clientWidth === 0) return;
            const visible = Math.round(pista.scrollLeft / pista.clientWidth);
            if (visible !== indice) {
                indice = visible;
                actualizar();
            }
        });
    });

    // con la pista enfocada las flechas del teclado pasan las noticias
    pista.addEventListener('keydown', function (evento) {
        if (evento.key === 'ArrowRight') {
            evento.preventDefault();
            mover(indice + 1);
        } else if (evento.key === 'ArrowLeft') {
            evento.preventDefault();
            mover(indice - 1);
        }
    });

    // si cambia el tamaño de la ventana la pista se recoloca en la noticia actual
    window.addEventListener('resize', function () {
        if (total > 0) pista.scrollLeft = indice * pista.clientWidth;
    });

    // se piden las noticias al servidor y se pintan de la mas reciente a la mas antigua
    fetch('data/noticias.json')
        .then(function (respuesta) {
            if (!respuesta.ok) throw new Error(respuesta.status);
            return respuesta.json();
        })
        .then(function (datos) {
            const noticias = datos.noticias.slice()
                .sort(function (a, b) { return aFecha(b.fecha) - aFecha(a.fecha); });

            if (noticias.length === 0) {
                mostrarAviso('No hay noticias por el momento.');
                return;
            }

            pista.textContent = '';
            noticias.forEach(function (noticia) { pista.appendChild(crearNoticia(noticia)); });

            total = noticias.length;
            indice = 0;
            pista.scrollLeft = 0;
            actualizar();
        })
        .catch(function (error) {
            // el navegador bloquea fetch() cuando la pagina se abre con doble clic (file://)
            if (location.protocol === 'file:') {
                mostrarAviso('Las noticias necesitan un servidor web. Abra la página con http:// en lugar de file://');
            } else {
                mostrarAviso('No se pudieron cargar las noticias en este momento.');
            }
            console.error('Error al cargar las noticias:', error);
        });

})();
