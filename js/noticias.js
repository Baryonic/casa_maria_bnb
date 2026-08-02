// Carga las noticias desde /data/noticias.json y las muestra como paneles desplegables

const contenedor = document.getElementById('noticias_lista');

// convierte una fecha dd/mm/aaaa en un objeto Date para poder ordenarlas
function aFecha(texto) {
    const partes = texto.trim().split('/');
    return new Date(partes[2], partes[1] - 1, partes[0]);
}

// crea el bloque html de una noticia
function crearNoticia(noticia) {
    const bloque = document.createElement('details');
    bloque.className = 'noticia';

    // el titular siempre visible, se pulsa para abrir la noticia
    const titular = document.createElement('summary');
    titular.innerHTML = '<span class="noticia_titulo"></span> <span class="noticia_fecha"></span>';
    titular.querySelector('.noticia_titulo').textContent = noticia.titulo.trim();
    titular.querySelector('.noticia_fecha').textContent = noticia.fecha;
    bloque.appendChild(titular);

    // el resumen y el contenido solo se ven al desplegar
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

// se piden las noticias al servidor y se pintan de la mas reciente a la mas antigua
fetch('data/noticias.json')
    .then(function (respuesta) {
        if (!respuesta.ok) throw new Error(respuesta.status);
        return respuesta.json();
    })
    .then(function (datos) {
        contenedor.textContent = '';
        datos.noticias
            .sort(function (a, b) { return aFecha(b.fecha) - aFecha(a.fecha); })
            .forEach(function (noticia) { contenedor.appendChild(crearNoticia(noticia)); });
    })
    .catch(function (error) {
        // el navegador bloquea fetch() cuando la pagina se abre con doble clic (file://)
        if (location.protocol === 'file:') {
            contenedor.textContent = 'Las noticias necesitan un servidor web. Abra la página con http:// en lugar de file://';
        } else {
            contenedor.textContent = 'No se pudieron cargar las noticias en este momento.';
        }
        console.error('Error al cargar las noticias:', error);
    });
