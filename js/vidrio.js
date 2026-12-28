// Cristal liquido sobre la foto del hero (solo con el estilo "staging-style"): en la galeria,
// el boton "Ver Galeria", las flechas y los puntos; en la portada, el boton "Reserva directo".
//
// Es el mismo cristal que el panel de Universe (Liquid Crystal UI): el canto curvo
// desvia la luz segun la ley de Snell y el centro va esmerilado. Alli el fondo es un
// lienzo WebGL; aqui son las fotos del hero, que se copian a una textura cada vez que
// se mueven. Solo se dibuja cuando algo cambia (scroll, tamaño, foto cargada, estilo).
//
// Un solo contexto WebGL dibuja todas las piezas (los navegadores limitan cuantos puede
// haber) y cada una se copia a su propio <canvas>.
//
// Sin WebGL queda un cristal esmerilado con css (clase vidrio_css).

(function () {
    'use strict';

    // los parametros del panel, elegidos en el ajustador (F4) de Universe.
    // El canto nunca es mas ancho que el radio: con radio 7, los 80 se quedan en 7 px.
    // El tinte es 0, por eso no se pinta ninguno.
    const CRISTAL = {
        grosor: 200,        // thickness
        canto: 80,          // bezel
        indice: 2.3,        // ior
        brillo: 0.31,       // specular
        esmerilado: 4,      // frost
        saturacion: 2.05,   // saturate
        radio: 7            // radius (el mismo que border-radius en css/staging_style.css)
    };
    const ESTILO = 'staging-style';
    const ANCHO_ESCENA = 1600;   // px: tope de la copia de las fotos (los archivos tienen 1024)

    const raiz = document.documentElement;
    const hero = document.querySelector('.galeria .hero, .inicio_hero');
    if (!hero) return;
    // lo que se desliza: la tira de fotos de la galeria. En la portada hay una sola foto, quieta
    const pista = hero.querySelector('.hero_pista') || hero;
    const HUECOS = '.hero_slide, .inicio_hero picture';
    const BOTONES = '.hero_overlay .cta, .hero_btn, .hero_punto, .inicio_hero_botones .boton_claro';


    /* ------------------------------------------------------------------
       BRILLO DEL CANTO: imagen calculada una vez por tamaño (Blinn-Phong)
       ------------------------------------------------------------------ */

    const circulo = function (t) { return Math.sqrt(1 - Math.pow(1 - t, 2)); };

    // perfil "lip": sube como un circulo y vuelve a bajar, como un labio
    function perfil(t) {
        const k = t * t * t * (t * (t * 6 - 15) + 10);
        return circulo(t) * (1 - k) + (1 - circulo(t)) * k;
    }

    function imagenBrillo(w, h, r, b) {
        const MUESTRAS = 256;
        const D = 0.001;
        const pendiente = new Float32Array(MUESTRAS);
        for (let i = 0; i < MUESTRAS; i++) {
            const t = (i + 0.5) / MUESTRAS;
            pendiente[i] = ((CRISTAL.grosor / b) * (perfil(Math.min(1, t + D)) - perfil(Math.max(0, t - D)))) / (2 * D);
        }

        // luz fija desde arriba a la derecha, a poca altura
        const angulo = -60 * Math.PI / 180;
        const altura = 15 * Math.PI / 180;
        const lx = Math.cos(angulo) * Math.cos(altura);
        const ly = Math.sin(angulo) * Math.cos(altura);
        const lz = Math.sin(altura);
        const l = Math.hypot(lx, ly, lz + 1);

        const lienzo = document.createElement('canvas');
        lienzo.width = w;
        lienzo.height = h;
        const ctx = lienzo.getContext('2d');
        const imagen = ctx.createImageData(w, h);
        const d = imagen.data;
        for (let y = 0; y < h; y++) {
            const cy = y + 0.5 - h / 2;
            for (let x = 0; x < w; x++) {
                const cx = x + 0.5 - w / 2;
                // distancia al borde y direccion hacia fuera en un rectangulo redondeado
                const qx = Math.abs(cx) - (w / 2 - r);
                const qy = Math.abs(cy) - (h / 2 - r);
                let dist, ox, oy;
                if (qx > 0 && qy > 0) {
                    const q = Math.hypot(qx, qy);
                    dist = r - q;
                    ox = Math.sign(cx) * qx / q;
                    oy = Math.sign(cy) * qy / q;
                } else if (qx > qy) {
                    dist = r - qx;
                    ox = Math.sign(cx);
                    oy = 0;
                } else {
                    dist = r - qy;
                    ox = 0;
                    oy = Math.sign(cy);
                }
                if (!(dist >= 0 && dist < b)) continue;
                const s = pendiente[Math.min(MUESTRAS - 1, Math.floor(dist / b * MUESTRAS))];
                const largo = Math.hypot(s, 1);
                const lado = (ox * lx / l + oy * ly / l) * s / largo;
                const alto = (lz + 1) / l / largo;
                const luz = Math.pow(Math.max(0, alto + lado), 18) + 0.6 * Math.pow(Math.max(0, alto - lado), 18);
                const p = (y * w + x) * 4;
                d[p] = d[p + 1] = d[p + 2] = 255;
                d[p + 3] = 255 * Math.min(1, luz * CRISTAL.brillo);
            }
        }
        ctx.putImageData(imagen, 0, 0);
        return lienzo.toDataURL();
    }


    /* ------------------------------------------------------------------
       CRISTAL: el mismo shader que Universe (liquidGlassFilter.js)
       ------------------------------------------------------------------ */

    const VERTICES = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

    // uBoton y uZona: x, y, ancho y alto en px css dentro del hero; uForma: radio, canto, grosor, esmerilado
    const FRAGMENTOS = `
precision highp float;
uniform sampler2D uFoto;
uniform vec4 uBoton;
uniform vec4 uZona;
uniform vec4 uForma;
uniform vec2 uOptica;   // indice, saturacion
uniform float uEscala;  // px del lienzo por px css

const int TOMAS = 24;

vec4 en(vec2 px) {
    return texture2D(uFoto, clamp((px - uZona.xy) / uZona.zw, 0.0, 1.0));
}

float circuloF(float t) { return sqrt(max(1.0 - (1.0 - t) * (1.0 - t), 0.0)); }
float circuloD(float t) { return (1.0 - t) / max(circuloF(t), 1e-3); }
float perfil(float t) {
    float k = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    return circuloF(t) * (1.0 - k) + (1.0 - circuloF(t)) * k;
}
float perfilD(float t) {
    float k = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
    float dk = 30.0 * t * t * (t - 1.0) * (t - 1.0);
    return circuloD(t) * (1.0 - 2.0 * k) + dk * (1.0 - 2.0 * circuloF(t));
}

void main() {
    vec2 local = vec2(gl_FragCoord.x / uEscala, uBoton.w - gl_FragCoord.y / uEscala);
    vec2 px = uBoton.xy + local;
    vec2 c = local - 0.5 * uBoton.zw;
    float r = uForma.x;
    vec2 q = abs(c) - (0.5 * uBoton.zw - r);
    float dist;
    vec2 o;
    if (q.x > 0.0 && q.y > 0.0) { float l = length(q); dist = r - l; o = sign(c) * q / max(l, 1e-4); }
    else if (q.x > q.y) { dist = r - q.x; o = vec2(sign(c.x), 0.0); }
    else { dist = r - q.y; o = vec2(0.0, sign(c.y)); }
    dist = max(dist, 0.0);   // la esquina la recorta el border-radius

    // rayo vertical que se refracta en la superficie (Snell) y cruza el cristal
    float b = uForma.y;
    vec2 desvio = vec2(0.0);
    if (dist < b) {
        float t = clamp(dist / b, 0.002, 1.0);
        float s = uForma.z / b * perfilD(t);
        float z = uForma.z * perfil(t);
        float largo = sqrt(1.0 + s * s);
        float cos1 = 1.0 / largo;
        float eta = 1.0 / uOptica.x;
        float cos2 = sqrt(max(0.0, 1.0 - eta * eta * (1.0 - cos1 * cos1)));
        float k = eta * cos1 - cos2;
        desvio = -o * (z * (k * -s / largo) / max(eta - k / largo, 1e-4));
    }

    // esmerilado: 24 tomas en espiral alrededor del punto, giradas en cada pixel
    vec2 base = px + desvio;
    float radio = uForma.w * smoothstep(0.15, 1.0, dist / max(b, 1.0));
    float giro = fract(sin(dot(px, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
    vec4 suma = vec4(0.0);
    for (int i = 0; i < TOMAS; i++) {
        float fi = float(i) + 0.5;
        float a = fi * 2.39996323 + giro;
        suma += en(base + radio * sqrt(fi / float(TOMAS)) * vec2(cos(a), sin(a)));
    }
    vec3 color = suma.rgb / float(TOMAS);
    float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
    gl_FragColor = vec4(clamp(mix(vec3(luma), color, uOptica.y), 0.0, 1.0), 1.0);
}`;

    let gl = null;
    let u = null;
    let horno = null;        // lienzo WebGL, fuera de la pagina, donde se dibuja cada pieza
    let escena = null;       // copia en 2d del hero entero, tal como se ve
    let piezas = null;       // una por boton: { cristal, ctx, medida }

    // mete en cada boton el <span> del cristal con su lienzo (el css da tamaño y sitio)
    function montar() {
        const botones = hero.querySelectorAll(BOTONES);
        return Array.prototype.map.call(botones, function (boton) {
            const cristal = document.createElement('span');
            cristal.className = 'vidrio';
            cristal.setAttribute('aria-hidden', 'true');
            const lienzo = document.createElement('canvas');
            cristal.appendChild(lienzo);
            boton.prepend(cristal);
            return { cristal: cristal, ctx: lienzo.getContext('2d'), medida: '' };
        });
    }

    function preparar() {
        horno = document.createElement('canvas');
        gl = horno.getContext('webgl', { alpha: false, antialias: false });
        if (!gl) return false;

        const programa = gl.createProgram();
        [[gl.VERTEX_SHADER, VERTICES], [gl.FRAGMENT_SHADER, FRAGMENTOS]].forEach(function (par) {
            const s = gl.createShader(par[0]);
            gl.shaderSource(s, par[1]);
            gl.compileShader(s);
            gl.attachShader(programa, s);
        });
        gl.linkProgram(programa);
        if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return false;
        gl.useProgram(programa);

        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const p = gl.getAttribLocation(programa, 'p');
        gl.enableVertexAttribArray(p);
        gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);

        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (par) {
            gl.texParameteri(gl.TEXTURE_2D, par[0], par[1]);
        });

        u = {};
        ['uBoton', 'uZona', 'uForma', 'uOptica', 'uEscala'].forEach(function (n) {
            u[n] = gl.getUniformLocation(programa, n);
        });

        escena = document.createElement('canvas').getContext('2d', { alpha: false });
        horno.addEventListener('webglcontextlost', rendirse);
        return true;
    }

    // sin WebGL (o si el navegador lo retira): cristal esmerilado con css
    function rendirse() {
        gl = null;
        hero.classList.add('vidrio_css');
    }

    // copia las fotos que se ven, colocadas como las deja object-fit: cover
    function copiarFotos(caja, escala) {
        const w = Math.max(1, Math.round(caja.width * escala));
        const h = Math.max(1, Math.round(caja.height * escala));
        if (escena.canvas.width !== w) escena.canvas.width = w;
        if (escena.canvas.height !== h) escena.canvas.height = h;
        escena.setTransform(1, 0, 0, 1, 0, 0);
        escena.fillStyle = getComputedStyle(hero).backgroundColor;
        escena.fillRect(0, 0, w, h);
        escena.setTransform(w / caja.width, 0, 0, h / caja.height, 0, 0);
        hero.querySelectorAll(HUECOS).forEach(function (hueco) {
            const foto = hueco.querySelector('img');
            const c = hueco.getBoundingClientRect();
            const x = c.left - caja.left;
            const y = c.top - caja.top;
            if (x >= caja.width || x + c.width <= 0) return;
            if (!foto || !foto.complete || !foto.naturalWidth) return;
            const k = Math.max(c.width / foto.naturalWidth, c.height / foto.naturalHeight);
            const fw = foto.naturalWidth * k;
            const fh = foto.naturalHeight * k;
            // object-position en tanto por ciento (50% 50% si no se ha puesto otra cosa)
            const sitio = getComputedStyle(foto).objectPosition.split(' ').map(parseFloat);
            // se dibuja la foto entera y se recorta el hueco: con srcset, naturalWidth no son los
            // pixeles reales del archivo y un recorte de origen caeria en otra parte de la foto
            escena.save();
            escena.beginPath();
            escena.rect(x, y, c.width, c.height);
            escena.clip();
            escena.drawImage(foto, x + (c.width - fw) * sitio[0] / 100, y + (c.height - fh) * sitio[1] / 100, fw, fh);
            escena.restore();
        });
    }

    function dibujarPieza(pieza, b, caja, escala) {
        const radio = Math.min(CRISTAL.radio, b.width / 2, b.height / 2);
        // en los puntos el canto se queda en un cuarto de la altura: si no, todo el punto seria
        // canto y se veria como ruido (al boton y a las flechas no les afecta)
        const canto = Math.max(1, Math.min(CRISTAL.canto, radio, b.height / 4));

        const medida = Math.round(b.width) + 'x' + Math.round(b.height);
        if (medida !== pieza.medida) {
            pieza.medida = medida;
            pieza.cristal.style.setProperty('--vidrio_brillo',
                'url(' + imagenBrillo(Math.round(b.width), Math.round(b.height), radio, canto) + ')');
        }
        if (!gl) return;

        const w = Math.max(1, Math.round(b.width * escala));
        const h = Math.max(1, Math.round(b.height * escala));
        const lienzo = pieza.ctx.canvas;
        if (lienzo.width !== w) lienzo.width = w;
        if (lienzo.height !== h) lienzo.height = h;
        // el horno solo crece: cada pieza usa su esquina de abajo a la izquierda
        if (horno.width < w) horno.width = w;
        if (horno.height < h) horno.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform4f(u.uBoton, b.left - caja.left, b.top - caja.top, b.width, b.height);
        gl.uniform4f(u.uForma, radio, canto, CRISTAL.grosor, CRISTAL.esmerilado);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        pieza.ctx.drawImage(horno, 0, horno.height - h, w, h, 0, 0, w, h);
    }

    function dibujar() {
        if (raiz.getAttribute('data-estilo') !== ESTILO) return;
        if (!piezas) {
            piezas = montar();
            if (!preparar()) rendirse();
            if (vigia) piezas.forEach(function (p) { vigia.observe(p.cristal); });
        }

        const caja = hero.getBoundingClientRect();
        if (caja.width < 2 || caja.height < 2) return;
        const escala = Math.min(window.devicePixelRatio || 1, 3);
        if (gl) {
            copiarFotos(caja, Math.min(escala, 2, Math.max(1, ANCHO_ESCENA / caja.width)));
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, escena.canvas);
            gl.uniform4f(u.uZona, 0, 0, caja.width, caja.height);
            gl.uniform2f(u.uOptica, CRISTAL.indice, CRISTAL.saturacion);
            gl.uniform1f(u.uEscala, escala);
        }
        // primero se miden todas y luego se dibujan, para no recalcular la pagina en cada una
        const cajas = piezas.map(function (p) { return p.cristal.getBoundingClientRect(); });
        piezas.forEach(function (p, i) {
            if (cajas[i].width >= 2 && cajas[i].height >= 2) dibujarPieza(p, cajas[i], caja, escala);
        });
    }

    // como mucho un dibujo por fotograma
    let pendiente = false;
    function pedir() {
        if (pendiente) return;
        pendiente = true;
        window.requestAnimationFrame(function () {
            pendiente = false;
            dibujar();
        });
    }

    // avisa cuando cambia de tamaño el hero o una pieza (el punto activo es mas ancho)
    const vigia = window.ResizeObserver ? new ResizeObserver(pedir) : null;
    if (vigia) vigia.observe(hero);
    pista.addEventListener('scroll', pedir, { passive: true });
    pista.addEventListener('load', pedir, true);   // cada foto del hero, al terminar de cargar
    window.addEventListener('resize', pedir);
    new MutationObserver(pedir).observe(raiz, { attributes: true, attributeFilter: ['data-estilo'] });
    pedir();
})();
