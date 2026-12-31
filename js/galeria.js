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
    // apaisadas que no son 3:2 (1024 x 683)
    const OTRO_ALTO = { 28: 768 };
    // miniaturas de 16 px (webp) dentro del propio script: se ven borrosas, con sus colores, hasta que llega la foto.
    // una foto nueva sin miniatura funciona igual, con el fondo liso
    const MINIATURAS = {
        8: 'UklGRmQAAABXRUJQVlA4IFgAAAAwAgCdASoQAAsAA4BaJYwC7ADSNG7Pi5O4gAD4yDQPsHyePVkP9Bb2PuDwaYS1/67YAnl7FZ7kvU50cXH9yhY1+Pm4MNMyaqze391knIfjPUBHmBqYwAAA',
        9: 'UklGRmoAAABXRUJQVlA4IF4AAABQAgCdASoQAAsAA4BaJZgCdAYvXgfIw/K89qAA+PwPJVYUW9QCHqCm2oPUEo7kNzWZ2j9UCQx6+lo6uFlt3IBC4Felx004p2KymogWhMjtDRvomn8CYj7k4tT/YAAA',
        10: 'UklGRnAAAABXRUJQVlA4IGQAAAAwAgCdASoQAAsAA4BaJagCdADp+4PzW/qEQAD+8Ivb8dyFr3eYUQPfxv6yXQ71bEnnViFpSS3wF05plyUDX05teQrMHAz39ySpIX2j9GT4CiNlbi/37W5H78OrbcYhVk57cAAA',
        11: 'UklGRmYAAABXRUJQVlA4IFoAAAAQAgCdASoQAAsAA4BaJQBOgB9Sx6Qo1eAAAPYjPiZZz8vel8mRn1fnJKXJj3u+Pbyr5gT3RZYIK2w8lEbT4v+jgQ9lFaB8Kv624V7cA00QiOIke1OZfrc4AAA=',
        12: 'UklGRnYAAABXRUJQVlA4IGoAAAAQAgCdASoQAAsAA4BaJbACdAYvDlI1eGYUAPhjJKGKeFWJl96w8jtAYqKBT/ePmOJQZUv8mV2a5iPIWHnBRaUjHru9lLbzDW919BZHYHq+jlyN4lLF2J9uUaDv63LJnl/JWU250KGKAAAA',
        13: 'UklGRlQAAABXRUJQVlA4IEgAAAAQAgCdASoQAAsAA4BaJZQAAp14slJEH8L8AP7v5U5tlkcW9/y7keNMTzyn5mo2Z3VbdZCPg2C7j0qkwEnSKzhynJs5saPJ8AA=',
        14: 'UklGRmYAAABXRUJQVlA4IFoAAADwAQCdASoQAAsAA4BaJZACdAD2KXcPkyAA/myfu9d+J5uzjuaZ9G8cy7bMBbK09xc4V1jdncQ0a5qH97htFw8wtDxerlCjPDPCDCH3jGadEG7VuiawRyKEIgA=',
        15: 'UklGRnYAAABXRUJQVlA4IGoAAAAwAgCdASoQAAsAA4BaJbACdAECmY9oXjyqAAD+gqS/m1JFtoQBBP0hhCBY+puNDTmv+uX6/FiJ0obb0MC6ZUwEk6nFqnJeQvvkMbzAFKZZL5g55bcRpHxbsd3T+RjstVeuRfK+8/m7xoAA',
        16: 'UklGRmYAAABXRUJQVlA4IFoAAABQAgCdASoQAAsAA4BaJQBWECYimWsOCKN2VAAA/vavisn5Wvrw9quA8vzU5AzK0m7+eQo6ya4VcWBrBeI5RqcEe5hfePPBoq5bsggaKAdsiIDJtKWs9fioAAA=',
        17: 'UklGRkgAAABXRUJQVlA4IDwAAADQAQCdASoLABAAA4BaJZwAAl3GoAVfAAD+9kaa2e3ZV9Ptv2cNlsqPxhQ3MJ46xnJboERNmDtH7TfgoAA=',
        18: 'UklGRmoAAABXRUJQVlA4IF4AAAAQAgCdASoQAAsAA4BaJYwAArJnvpPzqmAAAP7Ybk68h3s4EW5TXoUETAraU0W+ozCnysV7mp1mmAwmUsXOO3YLdxkVi23KgLn1o0oWix+5cun0N2WKz9L2GV6AAAAA',
        19: 'UklGRm4AAABXRUJQVlA4IGIAAAAwAgCdASoLABAAA4BaJbACdH8AE1v9cwBWgAD+cZ5frcYDwxgDfK6W8LXtL9Eh89VgEMshoGTyPhIoU16MPX7kAmWG+f6QIWzFwayuwJNUb0WXlvxhsdvX6fx3PTaptkAAAA==',
        20: 'UklGRk4AAABXRUJQVlA4IEIAAAAQAgCdASoLABAAA4BaJZwAAu1tS7DJXFAAAP73Ui27fH55+yQV7ofHhzu8f1Gb8ALUQC6V1vz7Z4Hqurj5wCKEAAA=',
        21: 'UklGRmAAAABXRUJQVlA4IFQAAADQAQCdASoQAAsAA4BaJQBdgBez+LcA4AD+6749R9gPZFZFUyUaAbtDhiItb8ikFYDazqRtV0jZZ5pGCG5h0NdHXYk+Fb4TcVUKmPyFGlP/SORnAAA=',
        22: 'UklGRl4AAABXRUJQVlA4IFIAAADwAQCdASoQAAsAA4BaJQBOgB7GOnPVrKAA/rfwF79pYWNDsBPILWaa63/zrDrVwYKbmYbGRKBR/5XdaE6lAXA/FEB4nAYSceovZj7Gp4pGZAAA',
        23: 'UklGRkwAAABXRUJQVlA4IEAAAAAwAgCdASoQAAsAA4BaJQBdgCK57YlByGLEAAD+uBMdITU1Wq4UhCgA/AZX7HSLsP7zk5SasaRKGwdn+oVjIAAA',
        24: 'UklGRloAAABXRUJQVlA4IE4AAAAwAgCdASoQAAsAA4BaJQBOj+ADM77o9JqjwAD+67Q/R921uIwTI+cGmqVstGDg9O08l5d8mH2KnbSSabAD0/QGwTFHAoTpzSjdJDNLAAA=',
        25: 'UklGRkQAAABXRUJQVlA4IDgAAAAwAgCdASoQAAsAA4BaJZQC7AEPA9AY80bCAAD+85aK7w7r8VCyFdbXW9Yl/FfM3pxsg5og4s4AAA==',
        26: 'UklGRnQAAABXRUJQVlA4IGgAAADwAQCdASoQAAsAA4BaJYgCdAC9V5Dc35gA/skkXULsuYjzLieBEmBoSQiNh0ugKUr5Fh1/aLoudIP8XkH0FySJ+1KeG7Uy6U6vXXzaaHn2Q2W5CwIlg+oY7EMM2QFUrpLPNDt9pgAAAA==',
        27: 'UklGRnIAAABXRUJQVlA4IGYAAAAQAgCdASoQAAsAA4BaJYgCdADhTk3TXpogAP7wgfYcKvUbNaUIXq+AHB/PyGMSTvBPTzu0Xw/e0w99taIK2Ci8wbDJWbeWlsPF9PR3QVvPyd79EwrGJGTP7Dw7KtMf05FSeTuQAAA=',
        28: 'UklGRk4AAABXRUJQVlA4IEIAAAAwAgCdASoQAAwAA4BaJYwCsAEerQPBLRfeAAD+Sgx6zJ4nbGdyrZA5wzmlGePCyXmONHXYYsqF29NhAYDeyrKgAAA=',
        29: 'UklGRmIAAABXRUJQVlA4IFYAAAAQAgCdASoQAAsAA4BaJaACdAEPSV82+UAAAP7hvg44ttnmcGNnSVa5O1jfAOZHjGLbYwM5TGH538NTajk7VuSE+cKvanTZrgPFERWZD9WuK708tcAAAA==',
        30: 'UklGRmIAAABXRUJQVlA4IFYAAADQAQCdASoQAAsAA4BaJQBOgB9pnBCXkAD+kVTSdlfr/IlLol3zcwjiWgbGfV26M4tYmILN3s2WD0xITImJuFWeNhWNJU/DmsIigYYy3m/YBlnSxMAAAA==',
        31: 'UklGRlAAAABXRUJQVlA4IEQAAAAQAgCdASoQAAsAA4BaJYwCdADc+km+wNkQAP7v28ib9bIJm5OhaQPpWJV1U5DhVE8MrNKBdZP7vNvxQsN3mhqMwwAAAA==',
        32: 'UklGRmAAAABXRUJQVlA4IFQAAAAQAgCdASoLABAAA4BaJZQCdAEW09wj7wLwAP6zeejYSXP183r8wUc8+OcQESanJ0X+CfuqwBBi5fvsR/g8MKNCleu7hqttYOcuM0hJA3NycEFAAAA=',
        33: 'UklGRmYAAABXRUJQVlA4IFoAAAAQAgCdASoQAAsAA4BaJZQCdAEerJAUB76gAPfe30JKJDonLS0Ve6w9XAqjKrLXh0SZntVBCuhjJZkqnS+7JZpGEYvd8qNCZNmKDeGzl2yz/UJukWEXFyIYAAA=',
        34: 'UklGRk4AAABXRUJQVlA4IEIAAAAwAgCdASoQAAsAA4BaJZwC7AELzu53cIkUwAD+37y8e2J0WTf9ZaAXbh2LEoF+tCiizYRG4rZX7aADS1JQa3+wAAA=',
        35: 'UklGRmIAAABXRUJQVlA4IFYAAAAQAgCdASoQAAsAA4BaJQBdgCKKjQPwIisAAP6Ru5kykOMXIn6hNkxX8/mFHZRA/BcH7WBB+MUOPhQXAspcKHwHtozxJEby3li6r2mqmwOmdaRBUNAAAA==',
        36: 'UklGRlwAAABXRUJQVlA4IFAAAADQAQCdASoLABAAA4BaJQBOgB5u2AOLEAD+C2Wn1U07Tc80r1Y9M+DrUxOFHjieqPRAIlsAOAb+o3+cL8KH+rbJ4/4uHAph6gjHKjK67HzwAA==',
        37: 'UklGRlwAAABXRUJQVlA4IFAAAADQAQCdASoQAAsAA4BaJYwCdACxhZEkAAD+x3qLpv1EdXpGIn3Jjx2wydtVOtF+2E6DW+Qdk22H+EqmfvOXvirogO43oJ4VsisIt6/VFgAAAA==',
        38: 'UklGRnAAAABXRUJQVlA4IGQAAADwAQCdASoQAAsAA4BaJbACdAYww/L8mgAA/uh03RvdhcyoMpIzXlv/hQrrnyRrVwFM86Hd93aqDtrU+jWZjKhJFywQi3AivAgZFkZc1S+0Q0EpNmWvuIOhpzyu/m3z34RdDkAA',
        39: 'UklGRmwAAABXRUJQVlA4IGAAAAAwAgCdASoQAAsAA4BaJQBOgB6J5P00uO5fAAD+tBEiI9KCGs93j8l7eauOnzm8y7eOdthuWgPwmJ0qcC0rgaXWrNi3afUbzU/IqBTwxFSQvccWGqyg94QquTCCHkAAAAA=',
        40: 'UklGRk4AAABXRUJQVlA4IEIAAADQAQCdASoQAAsAA4BaJZQCdAEORNtV0AD+6KO/Fo+rkcUAchGTytjAnGOt2OslbYdH8eC+tw9KSPomraJo5VAAAAA=',
        41: 'UklGRnYAAABXRUJQVlA4IGoAAAAQAgCdASoLABAAA4BaJYwC7ADhlTKhgcEAAP71ScPbTL2Egj92u1fv/h9xAu30JU+rC8JYNpz9cxX5BKRi/PiTh61uB/vcZSyWMYdZWTsMQ11kGpGDJWVmLUYdTxHzdKkm1sYeXFb7AAAA',
        42: 'UklGRlwAAABXRUJQVlA4IFAAAADwAQCdASoQAAsAA4BaJZQCdADp8kYDDAAA/vUCwHBQRo49kzldHv4bRtuRzqfo5l+ws0zwaGk5WKi8CAH/O617uJaCKScvhZ2Dg/t81iAAAA==',
        43: 'UklGRmYAAABXRUJQVlA4IFoAAADwAQCdASoLABAAA4BaJZACdAEegd9GNAAA/l9osBfiMLQTHT5ZyRbw+FT1DhTsDyYEH+Pm0y/5cJZQNin/fexUmy6lkY6WA2v8Xe+FEB1q/XNE/pg2YB7oAAA=',
        44: 'UklGRmgAAABXRUJQVlA4IFwAAADwAQCdASoQAAsAA4BaJYgCdAC2O4AyogAA/tqwm3/Js3+NvNpTSX54gYB8u39enACUDdmqhT+pFxXxrEp2GWlaTQ231/6mY7Ora+OQXlkvTlj+X0hNyQMQDgAAAA==',
        45: 'UklGRnQAAABXRUJQVlA4IGgAAAAQAgCdASoLABAAA4BaJbACdAdwBh9Zw0IAAPlz9rNBRmP9gC3oefZM45BTSk+WPfB9L5dzV8LnCUtaQLtvnDrCCYJcY5UXyRz/j5voU76RHpFG5ok2ZfN7UlDzcc8eQSaDcMKRIAAAAA==',
        46: 'UklGRmYAAABXRUJQVlA4IFoAAADwAQCdASoLABAAA4BaJYwCdADcn6Un/MAA/teIgf/an1lFj3Zecj4B6OinoylQWdJ4DrP4mD/l3LctFcu0r7wQaUwBUfMbvrfXHtO5sk10z+lK8C6LBReeAAA=',
        47: 'UklGRm4AAABXRUJQVlA4IGIAAAAQAgCdASoQAAsAA4BaJZACdAEVIBZVEJIAAP5oLAsp8FEo5ppjVfXAQrIruzuaatFANYBuvGqFOb/VOzRWPzkz9yIPKr21OE+weNRyP0orNzcCwvKGBmHuDyb1OxI553AAAA==',
        48: 'UklGRmwAAABXRUJQVlA4IGAAAAAwAgCdASoLABAAA4BaJbACdAEVcH7lqILWYAD6mmORyWlv9N2yl1XkiAJpawZF4xH1QjfnSx7Mlk0HmuDVuorV9qyN077zXiOTTH8Bh75CE1uwmInCvPftIwYOt7BAsAA=',
        49: 'UklGRlgAAABXRUJQVlA4IEwAAADwAQCdASoQAAsAA4BaJZwAApEQdTxWHAAA/tYiV99mSp84kJpFm7o1pqBn1M4fEtLJLdnzScwrssn7iYDAnD30Lo3BV7uzq9DXOxwA',
        50: 'UklGRlwAAABXRUJQVlA4IFAAAAAQAgCdASoQAAsAA4BaJZQCdADp+8ciuXAAAP7x4KFC90xnDTnzROdVWHoXG3Efk0N3NCg0zVmacSTd71ruYosnf37RGZ4DSU3l6fniVAAAAA==',
        51: 'UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoLABAAA4BaJaQAAu06AjezrQAA/vcO/SZa+SQskuumW5XLAiSpG7on7r7GAAAA'
    };

    // textos que ve el usuario, en el idioma de la pagina (<html lang="...">)
    const TEXTOS = {
        es: {
            // que se ve en cada foto, en orden (foto01 = la primera): lo leen los buscadores y los lectores de pantalla.
            // una foto nueva sin texto sale con su numero
            fotos: [
                'Jardín interior de noche, con flores rojas sobre una mesa de mosaico',
                'Habitación con dos camas y tres cuadros de ranas',
                'Habitación con dos camas, aire acondicionado y perchero',
                'Centro de flores y guías de viaje en la zona común',
                'Pasillo de las habitaciones al anochecer, con mesa y flores',
                'Pasillo junto al jardín al anochecer, con las luces encendidas',
                'Comedor y cocina compartida, con mesas, plantas y lámparas de mimbre',
                'Comedor al aire libre, con sillón de madera y vista al jardín interior',
                'Sala de estar y comedor, con la cocina compartida al fondo',
                'Zona común de noche, con el jardín interior iluminado y sillones',
                'Jardín interior y sillones bajo el techo de la terraza',
                'Comedor de noche, con velas en las mesas y botellero de madera',
                'Habitación con dos camas grandes, ventilador de techo y aire acondicionado',
                'Patio de parqueo privado frente a las habitaciones, al anochecer',
                'Vela y maceta sobre una mesa del comedor',
                'Letrero de Casa María en la entrada, de noche',
                'Baño privado con ducha, lavamanos y piso de mosaico',
                'Terraza con jardín interior, sillones y helechos colgantes',
                'Entrada a la casa, entre setos y palmeras altas',
                'Habitación con dos camas de colcha estampada y ventilador de techo',
                'Mesa y sillas junto a las habitaciones, frente al jardín',
                'Habitación con dos camas, sillón y aire acondicionado',
                'Baño privado con ducha de cristal y toallas de Casa María',
                'Lavamanos con espejo redondo en un baño privado',
                'Ducha y toallas bordadas de Casa María',
                'Sala de estar con sofás de mimbre, comedor y cuadros',
                'Rincón con sofá de cuero y flores junto a la puerta',
                'Toallas blancas bordadas con el nombre Casa María',
                'Fachada de Casa María desde la calle, con seto y árboles',
                'Habitación con dos camas y cuadros de monos y de un perezoso',
                'Habitación con dos camas de colcha gris y lámpara encendida',
                'Baño privado con lavamanos de sobremesa, secador y ducha',
                'Pasillo exterior con el cuadro de un mono y mecedoras blancas',
                'Habitación con una cama, mesita de noche y cuadro de flores',
                'Habitación con dos camas de colcha verde y cuadros de flores tropicales',
                'Mesa del comedor con una orquídea y el jardín detrás',
                'Habitación con una cama, aire acondicionado y baño privado',
                'Sala de estar vista entre las plantas del jardín',
                'Sala de estar, comedor y cocina compartida, abiertos al jardín',
                'Habitación con dos camas, sillón y perchero',
                'Toalla de Casa María bajo el lavamanos',
                'Habitación amplia con dos camas, mesa y espejo',
                'Puerta con vidrios de colores entre las plantas',
                'Sala de estar con sofás blancos y el cuadro de un quetzal',
                'Estantería de madera con libros',
                'Sillas blancas de mimbre en el pasillo de las habitaciones',
                'Comedor con mesas de madera, orquídeas y un cuadro de calas',
                'Sillones de mimbre y puertas con vidrios de colores',
                'Habitación pequeña con una cama y el baño privado al fondo',
                'Habitación con dos camas, silla, mesa con agua y aire acondicionado',
                'Ducha con jabón y toallas de Casa María'
            ],
            foto: 'Casa María Airport B&B, fotografía ',
            de: ' de ',
            verFoto: 'Ver foto ',
            ampliar: 'Ampliar: '
        },
        en: {
            fotos: [
                'Indoor garden at night, with red flowers on a mosaic table',
                'Room with two beds and three paintings of frogs',
                'Room with two beds, air conditioning and a clothes rack',
                'Flower arrangement and travel guides in the common area',
                'Walkway by the rooms at dusk, with a table and flowers',
                'Walkway beside the garden at dusk, with the lights on',
                'Dining area and shared kitchen, with tables, plants and wicker lamps',
                'Open-air dining area, with a wooden armchair and a view of the indoor garden',
                'Living and dining area, with the shared kitchen at the back',
                'Common area at night, with the indoor garden lit up and armchairs',
                'Indoor garden and armchairs under the terrace roof',
                'Dining area at night, with candles on the tables and a wooden wine rack',
                'Room with two large beds, ceiling fan and air conditioning',
                'Private parking area in front of the rooms at dusk',
                'Candle and flowerpot on a dining table',
                'Casa María sign at the entrance at night',
                'Private bathroom with shower, washbasin and patterned floor tiles',
                'Terrace with indoor garden, armchairs and hanging ferns',
                'Driveway to the house, between hedges and tall palm trees',
                'Room with two beds with patterned covers and a ceiling fan',
                'Table and chairs outside the rooms, facing the garden',
                'Room with two beds, an armchair and air conditioning',
                'Private bathroom with glass shower and Casa María towels',
                'Washbasin with a round mirror in a private bathroom',
                'Shower and embroidered Casa María towels',
                'Living area with wicker sofas, dining tables and paintings',
                'Corner with a leather sofa and flowers by the door',
                'White towels embroidered with the name Casa María',
                'Casa María seen from the street, with hedge and trees',
                'Room with two beds and paintings of monkeys and a sloth',
                'Room with two beds with grey covers and a lamp on',
                'Private bathroom with countertop basin, hair dryer and shower',
                'Outdoor walkway with a painting of a monkey and white rocking chairs',
                'Room with one bed, a bedside table and a painting of flowers',
                'Room with two beds with green covers and paintings of tropical flowers',
                'Dining table with an orchid and the garden behind',
                'Room with one bed, air conditioning and private bathroom',
                'Living area seen through the garden plants',
                'Living area, dining area and shared kitchen, open to the garden',
                'Room with two beds, an armchair and a clothes rack',
                'Casa María towel under the washbasin',
                'Spacious room with two beds, a table and a mirror',
                'Door with coloured glass among the plants',
                'Living area with white sofas and a painting of a quetzal',
                'Wooden shelves with books',
                'White wicker chairs along the walkway by the rooms',
                'Dining area with wooden tables, orchids and a painting of calla lilies',
                'Wicker armchairs and doors with coloured glass',
                'Small room with one bed and the private bathroom behind',
                'Room with two beds, a chair, a table with water and air conditioning',
                'Shower with soap and Casa María towels'
            ],
            foto: 'Casa María Airport B&B, photo ',
            de: ' of ',
            verFoto: 'Show photo ',
            ampliar: 'Enlarge: '
        }
    };
    const IDIOMA = (document.documentElement.lang || 'es').slice(0, 2).toLowerCase();
    const T = TEXTOS[IDIOMA] || TEXTOS.es;

    // que se ve en la foto; sin texto en la lista, su numero
    function descripcion(numero) {
        return T.fotos[numero - 1] || T.foto + numero;
    }

    // numero de una foto a partir de su ruta: ../images/foto08.jpg -> 8
    function numeroDeRuta(ruta) {
        return Number((ruta.match(/foto(\d+)\.jpg$/) || [])[1]);
    }

    // proporcion real de una foto, conocida antes de pedirla
    function proporcion(numero) {
        return VERTICALES.includes(numero) ? '512 / 768' : '1024 / ' + (OTRO_ALTO[numero] || 683);
    }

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
        const numero = numeroDeRuta(ruta);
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
            imagen.alt = descripcion(numeroDeRuta(ruta)) + ' (' + (i + 1) + T.de + fotos.length + ')';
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
            pieza.setAttribute('aria-label', T.ampliar + descripcion(numero));
            // el hueco tiene desde el principio la forma de la foto: si creciera al llegar,
            // las columnas se repartirian otra vez y las fotos cambiarian de sitio
            pieza.style.aspectRatio = proporcion(numero);
            if (MINIATURAS[numero]) {
                pieza.style.backgroundImage = 'url(data:image/webp;base64,' + MINIATURAS[numero] + ')';
            }

            const marco = document.createElement('picture');
            const fuente = document.createElement('source');
            fuente.type = 'image/webp';
            // el ancho real (1024 o 512) da igual aqui: el navegador solo compara
            // 480w con lo que necesita y, si no le basta, pide la grande
            fuente.srcset = rutaFoto(numero, '-480.webp') + ' 480w, ' + rutaFoto(numero, '.webp') + ' 1024w';
            // en un movil la de 480 ya da mas de dos puntos por pixel: la grande gastaba el triple de datos sin verse mejor
            fuente.sizes = '(max-width: 480px) 160px, (min-width: 1180px) 310px, (min-width: 880px) 33vw, 50vw';
            marco.appendChild(fuente);

            const imagen = document.createElement('img');
            imagen.alt = descripcion(numero);
            // carga diferida nativa: el navegador solo pide la foto al acercarse a la pantalla
            // (loading va antes que src para que la foto no se pida de inmediato)
            imagen.loading = 'lazy';
            imagen.decoding = 'async';
            imagen.src = ruta;

            imagen.addEventListener('load', function () {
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

        // cuando la pagina ya esta cargada se piden las demas fotos por adelantado, de arriba abajo y de seis en seis,
        // para que esten listas al bajar. Con el ahorro de datos activado se quedan en carga diferida
        function pedirPorAdelantado() {
            if (navigator.connection && navigator.connection.saveData) return;
            const cola = Array.prototype.slice.call(mosaico.querySelectorAll('img'))
                .map(function (imagen) { return { imagen: imagen, alto: imagen.getBoundingClientRect().top }; })
                .sort(function (a, b) { return a.alto - b.alto; });

            function siguiente() {
                let imagen;
                do {
                    if (!cola.length) return;
                    imagen = cola.shift().imagen;
                } while (imagen.complete && imagen.naturalWidth);
                imagen.addEventListener('load', siguiente, { once: true });
                imagen.addEventListener('error', siguiente, { once: true });
                imagen.loading = 'eager';
            }
            for (let i = 0; i < 6; i++) siguiente();
        }
        if (document.readyState === 'complete') pedirPorAdelantado();
        else window.addEventListener('load', pedirPorAdelantado, { once: true });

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
