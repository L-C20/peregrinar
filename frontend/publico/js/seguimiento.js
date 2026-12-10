// =====================================================
// TIENDA · SEGUIR MI PEDIDO
//
// El cliente busca con el número de pedido, con el email o con
// los dos. Si el número no coincide con el email, o no hay
// pedidos, responde lo mismo, así que no se puede averiguar qué
// pedidos hay.
// =====================================================

(function () {

    const { crear, reemplazar } = EP.tienda;

    const principal = document.querySelector("main");

    const ESTADOS = {
        pendiente: "Pendiente de confirmación",
        confirmado: "Confirmado",
        preparando: "En preparación",
        enviado: "Enviado",
        entregado: "Entregado",
        cancelado: "Cancelado"
    };

    const PAGOS = {
        sin_pago: "A coordinar",
        pendiente: "Pago pendiente",
        aprobado: "Pagado",
        rechazado: "Pago no completado"
    };


    function campo(etiqueta, control) {
        return crear("div", { clase: "campo-tienda" }, [
            crear("label", { clase: "campo-tienda__etiqueta", for: control.id }, [etiqueta]),
            control
        ]);
    }


    function pagina(config, contenido) {
        return crear("div", { clase: "contenido-pagina" }, [
            crear("h1", { clase: "contenido-pagina__titulo", texto: "Seguir mi pedido" }),
            crear("p", {
                clase: "contenido-pagina__subtitulo",
                texto: "Ingresá el número de pedido o el email de la compra. Podés usar los dos si querés."
            }),
            contenido
        ]);
    }


    function formulario(config, aviso) {

        const numero = crear("input", {
            clase: "campo-tienda__control", id: "sNumero", type: "number",
            min: "1", inputmode: "numeric"
        });

        const email = crear("input", {
            clase: "campo-tienda__control", id: "sEmail", type: "email",
            autocomplete: "email"
        });

        const boton = crear("button", {
            clase: "ep-boton ep-boton--primario", type: "submit", texto: "Buscar pedido"
        });

        const form = crear("form", {
            style: "display:grid;gap:14px;max-width:420px;margin:24px auto 0"
        }, [
            campo("Número de pedido (opcional)", numero),
            campo("Email de la compra (opcional)", email),
            aviso && crear("p", { clase: "campo-tienda__pista", texto: aviso }),
            boton
        ]);

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();

            // Solo se envía lo que se completó.
            const cuerpo = {};
            if (numero.value.trim()) cuerpo.numero = numero.value.trim();
            if (email.value.trim()) cuerpo.email = email.value.trim();

            if (Object.keys(cuerpo).length === 0) {
                reemplazar(principal, pagina(config, formulario(config,
                    "Ingresá el número de pedido o el email de la compra")));
                return;
            }

            boton.disabled = true;
            try {
                const pedidos = await EP.api.post("/api/public/pedidos/seguimiento", cuerpo,
                                                  { redirigirEn401: false });
                resultado(pedidos, config);
            } catch (falla) {
                reemplazar(principal, pagina(config, formulario(config, falla.message)));
            }
        });

        return form;
    }


    function tarjetaPedido(pedido, config) {

        const precio = (valor) => {
            try {
                return new Intl.NumberFormat("es-AR", {
                    style: "currency", currency: config.moneda.codigo, minimumFractionDigits: 2
                }).format(Number(valor) || 0);
            } catch {
                return `${config.moneda.simbolo} ${Number(valor).toFixed(2)}`;
            }
        };

        return crear("div", { clase: "resumen", style: "max-width:520px;margin:24px auto 0" }, [
            crear("div", { clase: "resumen__linea" }, [
                crear("span", { texto: "Pedido" }),
                crear("span", { texto: `#${pedido.numero}` })
            ]),
            crear("div", { clase: "resumen__linea" }, [
                crear("span", { texto: "Estado" }),
                crear("span", { texto: ESTADOS[pedido.estado] || pedido.estado })
            ]),
            crear("div", { clase: "resumen__linea" }, [
                crear("span", { texto: "Pago" }),
                crear("span", { texto: PAGOS[pedido.pago_estado] || "A coordinar" })
            ]),
            ...pedido.items.map(item => crear("div", { clase: "resumen__linea" }, [
                crear("span", { texto: `${item.cantidad} × ${item.nombre}` }),
                crear("span", { texto: precio(item.subtotal) })
            ])),
            crear("div", { clase: "resumen__linea resumen__linea--total" }, [
                crear("span", { texto: "Total" }),
                crear("span", { texto: precio(pedido.total) })
            ])
        ]);
    }


    function resultado(pedidos, config) {

        EP.tienda.aplicarSeo(config, { titulo: "Seguir mi pedido" });

        reemplazar(principal, pagina(config, crear("div", {}, [
            ...pedidos.map(pedido => tarjetaPedido(pedido, config)),
            crear("p", {
                clase: "campo-tienda__pista",
                style: "margin-top:16px;text-align:center",
                texto: "¿Tenés alguna duda sobre la entrega? Escribinos desde Contacto."
            }),
            crear("div", { style: "text-align:center" }, [
                crear("a", {
                    clase: "ep-boton ep-boton--secundario", href: "/seguimiento",
                    style: "margin-top:16px;display:inline-block", texto: "Buscar otro pedido"
                })
            ])
        ])));
    }


    (async () => {
        const config = await EP.tienda.iniciar({ seccion: null });
        EP.tienda.aplicarSeo(config, { titulo: "Seguir mi pedido" });
        reemplazar(principal, pagina(config, formulario(config)));
    })();

})();
