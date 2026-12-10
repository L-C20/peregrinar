// =====================================================
// TIENDA · PEDIDO
//
// A esta página vuelve el cliente desde Mercado Pago, con
// ?ref=<id del pedido>. Muestra cómo quedó el cobro. El estado
// lo actualiza el aviso de Mercado Pago, así que si todavía no
// llegó, se indica y se puede recargar.
// =====================================================

(function () {

    const { crear, reemplazar } = EP.tienda;

    const principal = document.querySelector("main");


    function vista(pedido, config) {

        const precio = (valor) => {
            try {
                return new Intl.NumberFormat("es-AR", {
                    style: "currency", currency: config.moneda.codigo, minimumFractionDigits: 2
                }).format(Number(valor) || 0);
            } catch {
                return `${config.moneda.simbolo} ${Number(valor).toFixed(2)}`;
            }
        };

        // Lo que se le dice al cliente depende de lo que informó
        // Mercado Pago. Si el pedido no se cobra por Mercado Pago,
        // se indica que la tienda lo coordina.
        const cobrado = pedido.pago_estado === "aprobado";
        const pendiente = pedido.pago_estado === "pendiente";
        const rechazado = pedido.pago_estado === "rechazado";

        const titulo = cobrado ? "¡Pago recibido!"
                     : pendiente ? "Esperando la confirmación del pago"
                     : rechazado ? "El pago no se completó"
                     : "¡Gracias por tu pedido!";

        const texto = cobrado
            ? `Tu pedido #${pedido.numero} está confirmado. Te contactamos para coordinar la entrega.`
            : pendiente
            ? "Si ya pagaste, puede tardar unos minutos en confirmarse. Recargá esta página para ver el estado."
            : rechazado
            ? "No llegó a cobrarse. Podés volver a intentarlo desde el carrito o escribirnos."
            : `Tu pedido #${pedido.numero} quedó registrado. Te contactamos para coordinar el pago y la entrega.`;

        return crear("div", { clase: "contenido-pagina" }, [
            crear("div", { clase: "confirmado" }, [

                crear("div", { clase: "confirmado__marca", texto: cobrado ? "✓" : "•" }),

                crear("h1", { clase: "contenido-pagina__titulo", texto: titulo }),

                crear("p", { clase: "contenido-pagina__subtitulo", texto: texto }),

                crear("div", { clase: "resumen" }, [
                    ...pedido.items.map(item => crear("div", { clase: "resumen__linea" }, [
                        crear("span", { texto: `${item.cantidad} × ${item.nombre}` }),
                        crear("span", { texto: precio(item.subtotal) })
                    ])),

                    crear("div", { clase: "resumen__linea resumen__linea--total" }, [
                        crear("span", { texto: "Total" }),
                        crear("span", { texto: precio(pedido.total) })
                    ]),

                    pedido.metodo_pago && crear("div", { clase: "resumen__linea" }, [
                        crear("span", { texto: "Forma de pago" }),
                        crear("span", { texto: pedido.metodo_pago })
                    ])
                ]),

                crear("div", {
                    style: "display:flex;gap:12px;justify-content:center;margin-top:24px;flex-wrap:wrap"
                }, [
                    pendiente && crear("button", {
                        clase: "ep-boton ep-boton--secundario", type: "button",
                        onClick: () => location.reload()
                    }, ["Actualizar estado"]),
                    crear("a", {
                        clase: "ep-boton ep-boton--primario", href: "/catalogo", texto: "Seguir mirando"
                    })
                ])
            ])
        ]);
    }


    function noEncontrado() {
        return crear("div", { clase: "contenedor" }, [
            EP.piezas.vacio({
                titulo: "No encontramos ese pedido",
                texto: "Si pagaste desde Mercado Pago, el pedido figura en tu cuenta. Si tenés dudas, escribinos.",
                accion: crear("a", {
                    clase: "ep-boton ep-boton--primario", href: "/contacto", texto: "Contactanos"
                })
            })
        ]);
    }


    (async () => {

        const config = await EP.tienda.iniciar({ seccion: null });

        const ref = new URLSearchParams(location.search).get("ref");

        if (!ref) {
            reemplazar(principal, noEncontrado());
            return;
        }

        let pedido;

        try {
            pedido = await EP.api.get(`/api/public/pedidos/${encodeURIComponent(ref)}`,
                                      { redirigirEn401: false });
        } catch {
            reemplazar(principal, noEncontrado());
            return;
        }

        EP.tienda.aplicarSeo(config, { titulo: `Pedido #${pedido.numero}` });

        reemplazar(principal, vista(pedido, config));

    })();

})();
