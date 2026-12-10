// =====================================================
// TIENDA · PAGINAS DE CONTENIDO
//
// Un solo archivo para las tres pantallas que solo muestran
// lo que el cliente cargó desde el panel: las páginas de
// texto, las preguntas frecuentes y el contacto.
//
// Cuál dibujar se decide con data-pagina en el <body>.
// =====================================================

(function () {

    const { crear, reemplazar, icono } = EP.tienda;

    const principal = document.querySelector("main");


    // =================================================
    // PAGINA DE TEXTO  ·  /p/:clave
    // =================================================

    // Diseño común de las páginas de texto: una portada con el título,
    // el texto en una columna cómoda y, en algunas páginas, un cierre
    // con botones. La imagen de arriba (si la hay) va en la portada.
    // Si la imagen de la página se usa como fondo, va detrás de todo
    // con la transparencia que eligió el dueño en el panel.

    const CIERRES = {
        "nosotros": {
            titulo: "¿Te interesa lo que hacemos?",
            acciones: [
                { texto: "Ver el catálogo", href: "/catalogo", primario: true },
                { texto: "Escribinos", href: "/contacto" }
            ]
        },
        "trabajos-personalizados": {
            titulo: "¿Tenés algo en mente?",
            acciones: [
                { texto: "Pedir un presupuesto", href: "/contacto", primario: true },
                { texto: "Ver el catálogo", href: "/catalogo" }
            ]
        }
    };


    // Hay tiendas que llaman a la página "personalizados" (como Editorial)
    // y otras "trabajos-personalizados" (la plantilla nueva). Las dos
    // reciben el mismo cierre.
    CIERRES.personalizados = CIERRES["trabajos-personalizados"];


    function portada({ titulo, subtitulo, imagen }) {

        const fondo = imagen
            ? `linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,.45)), url("${imagen.replace(/"/g, "%22")}")`
            : null;

        return crear("header", {
            clase: "nosotros__portada" + (fondo ? " nosotros__portada--con-imagen" : ""),
            style: fondo ? `background-image: ${fondo}` : null
        }, [
            crear("h1", { clase: "nosotros__titulo", texto: titulo }),
            subtitulo && crear("p", { clase: "nosotros__subtitulo", texto: subtitulo })
        ]);
    }


    function disenoPaginaTexto(pagina) {

        // El contenido es HTML simple escrito desde el panel por el
        // dueño de la tienda: es contenido propio, no de terceros.
        const cuerpo = crear("div", { clase: "texto-rico nosotros__texto" });
        cuerpo.innerHTML = pagina.contenido || "";

        const cierre = CIERRES[pagina.clave];

        const diseno = crear("div", { clase: "nosotros" }, [
            portada({ titulo: pagina.titulo, subtitulo: pagina.subtitulo, imagen: pagina.imagen_url }),

            crear("div", { clase: "nosotros__cuerpo" }, [
                cuerpo,

                cierre && crear("div", { clase: "nosotros__cierre" }, [
                    crear("h2", { clase: "nosotros__cierre-titulo", texto: cierre.titulo }),
                    crear("div", { clase: "nosotros__acciones" }, cierre.acciones.map(accion =>
                        crear("a", {
                            clase: "ep-boton " + (accion.primario ? "ep-boton--primario" : "ep-boton--secundario"),
                            href: accion.href,
                            texto: accion.texto
                        })
                    ))
                ])
            ])
        ]);

        if (!pagina.fondo_url) return diseno;

        return crear("div", { clase: "pagina-con-fondo" }, [
            crear("div", {
                clase: "pagina-con-fondo__capa",
                style: `opacity: ${(pagina.opacidad_fondo ?? 100) / 100}; ` +
                       `background-image: url("${pagina.fondo_url.replace(/"/g, "%22")}")`
            }),
            diseno
        ]);
    }


    async function paginaDeTexto(config) {

        const clave = decodeURIComponent(
            location.pathname.split("/").filter(Boolean).pop() || ""
        );

        let pagina;

        try {
            pagina = await EP.api.get(`/api/public/paginas/${encodeURIComponent(clave)}`,
                                      { redirigirEn401: false });

        } catch (error) {
            reemplazar(principal, crear("div", { clase: "contenedor" }, [
                EP.piezas.vacio({
                    titulo: error.estado === 404 ? "Esta página no existe" : "No pudimos cargarla",
                    texto: error.estado === 404
                        ? "Puede que el enlace esté mal escrito."
                        : error.message,
                    accion: crear("a", {
                        clase: "ep-boton ep-boton--primario", href: "/", texto: "Ir al inicio"
                    })
                })
            ]));
            return;
        }

        EP.tienda.aplicarSeo(config, { titulo: pagina.titulo });

        reemplazar(principal, disenoPaginaTexto(pagina));
    }


    // =================================================
    // PREGUNTAS FRECUENTES
    // =================================================

    async function preguntas(config) {

        EP.tienda.aplicarSeo(config, { titulo: "Preguntas frecuentes" });

        let lista;

        try {
            lista = await EP.api.get("/api/public/faq", { redirigirEn401: false });
        } catch (error) {
            reemplazar(principal, EP.piezas.error(error.message));
            return;
        }

        // Misma portada que el resto de las páginas de texto, y cada
        // pregunta como una tarjeta que se despliega al tocarla.
        if (lista.length === 0) {
            reemplazar(principal, crear("div", { clase: "nosotros" }, [
                portada({ titulo: "Preguntas frecuentes" }),
                crear("div", { clase: "nosotros__cuerpo" }, [
                    EP.piezas.vacio({
                        titulo: "Todavía no cargamos preguntas",
                        texto: "Si tenés una duda, escribinos y te respondemos.",
                        accion: crear("a", {
                            clase: "ep-boton ep-boton--primario",
                            href: "/contacto", texto: "Contactanos"
                        })
                    })
                ])
            ]));
            return;
        }

        reemplazar(principal, crear("div", { clase: "nosotros" }, [
            portada({ titulo: "Preguntas frecuentes", subtitulo: "Lo que más nos consultan." }),
            crear("div", { clase: "nosotros__cuerpo preguntas" },
                lista.map((item, indice) =>
                    crear("details", { clase: "pregunta", open: indice === 0 }, [
                        crear("summary", { texto: item.pregunta }),
                        crear("div", { clase: "pregunta__respuesta", texto: item.respuesta })
                    ])
                )
            )
        ]));
    }


    // =================================================
    // CONTACTO
    // =================================================

    function contacto(config) {

        EP.tienda.aplicarSeo(config, { titulo: "Contacto" });

        const c = config.contacto || {};

        const whatsapp = String(c.whatsapp || "").replace(/\D/g, "");

        const datos = [
            c.telefono && ["telefono", "Teléfono", c.telefono, `tel:${c.telefono}`],
            // El número se guarda en dígitos porque así lo pide wa.me.
            // Mostrarlo crudo queda feo y no hay un formato que sirva
            // para todos los países, así que se muestra la acción.
            whatsapp && ["whatsapp", "WhatsApp", "Escribinos por WhatsApp",
                         `https://wa.me/${whatsapp}`],
            c.email && ["correo", "Email", c.email, `mailto:${c.email}`],
            c.direccion && ["lugar", "Dónde estamos",
                [c.direccion, c.ciudad, c.provincia].filter(Boolean).join(", "), null],
            c.horarios && ["reloj", "Horarios", c.horarios, null]
        ].filter(Boolean);


        // Los canales de escritura o llamada son acciones: cada uno es
        // una tarjeta grande que abre la app correspondiente. Lo demás
        // (dirección, horarios) es información y va en tarjetas simples.
        const ACCION = { telefono: "Llamar", whatsapp: "Escribir", correo: "Enviar email" };

        const canales = datos.filter(([nombreIcono]) => ACCION[nombreIcono])
            .map(([nombreIcono, clave, valor, enlace]) =>
                crear("a", {
                    clase: "canal",
                    href: enlace,
                    target: enlace.startsWith("http") ? "_blank" : null,
                    rel: enlace.startsWith("http") ? "noopener noreferrer" : null
                }, [
                    crear("span", { clase: "canal__icono" }, [icono(nombreIcono)]),
                    crear("span", { clase: "canal__clave", texto: clave }),
                    crear("span", { clase: "canal__valor", texto: valor }),
                    crear("span", { clase: "canal__accion", texto: `${ACCION[nombreIcono]} →` })
                ]));

        const informacion = datos.filter(([nombreIcono]) => !ACCION[nombreIcono])
            .map(([nombreIcono, clave, valor]) =>
                crear("div", { clase: "tarjeta-info" }, [
                    crear("div", { clase: "tarjeta-info__titulo" }, [
                        icono(nombreIcono),
                        crear("span", { texto: clave })
                    ]),
                    crear("p", { clase: "tarjeta-info__texto", texto: valor })
                ]));

        const tarjetas = [
            ...informacion,

            c.mapa_url && crear("div", { clase: "tarjeta-info tarjeta-info--mapa" }, [
                crear("iframe", {
                    clase: "mapa",
                    src: c.mapa_url,
                    loading: "lazy",
                    title: "Dónde estamos",
                    referrerpolicy: "no-referrer-when-downgrade"
                })
            ]),

            config.redes.length > 0 && crear("div", { clase: "tarjeta-info" }, [
                crear("div", { clase: "tarjeta-info__titulo", texto: "Seguinos" }),
                crear("div", { clase: "redes" }, config.redes.map(red =>
                    crear("a", {
                        clase: "red",
                        href: red.url,
                        target: "_blank",
                        rel: "noopener noreferrer",
                        "aria-label": red.etiqueta || red.red
                    }, [icono(red.red)])
                ))
            ]),

            config.medios_pago.length > 0 && crear("div", { clase: "tarjeta-info" }, [
                crear("div", { clase: "tarjeta-info__titulo", texto: "Formas de pago" }),
                crear("div", { clase: "pagos" }, config.medios_pago.map(medio =>
                    crear("span", { clase: "pago", texto: medio.nombre })
                ))
            ])
        ];

        const cuerpo = datos.length > 0
            ? [
                canales.length > 0 && crear("div", { clase: "canales" }, canales),
                tarjetas.some(Boolean) && crear("div", { clase: "contacto-info" }, tarjetas)
              ]
            : EP.piezas.vacio({
                titulo: "Todavía no cargamos los datos de contacto",
                texto: "Muy pronto vas a poder encontrarnos por acá."
              });


        reemplazar(principal, crear("div", { clase: "contenido-pagina contacto-pagina" }, [
            crear("header", { clase: "contacto-cabecera" }, [
                crear("h1", { clase: "contacto-cabecera__titulo", texto: "Contacto" }),
                crear("p", {
                    clase: "contacto-cabecera__texto",
                    texto: "Escribinos y te respondemos a la brevedad."
                })
            ]),
            crear("div", { clase: "contacto-cuerpo" }, cuerpo)
        ]));
    }


    // =================================================
    // ARRANQUE
    // =================================================

    const PANTALLAS = {
        pagina: { seccion: null, dibujar: paginaDeTexto },
        faq: { seccion: "faq", dibujar: preguntas },
        contacto: { seccion: "contacto", dibujar: contacto }
    };


    (async () => {

        const cual = document.body.dataset.pagina;
        const pantalla = PANTALLAS[cual];

        if (!pantalla) return;

        // En las páginas de texto la sección activa del menú es la
        // propia clave, para que quede marcada en el menú.
        const seccion = pantalla.seccion ??
            `pagina:${decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "")}`;

        const config = await EP.tienda.iniciar({ seccion });

        await pantalla.dibujar(config);

    })();

})();
