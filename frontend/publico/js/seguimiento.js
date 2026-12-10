// =====================================================
// TIENDA · SEGUIR MI PEDIDO
//
// El cliente busca su pedido con el número y el email de la
// compra. El backend responde lo mismo si no existe o si el email
// no coincide, así que no se puede averiguar qué pedidos hay.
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


    function formulario(config, aviso) {

        const numero = crear("input", {
            clase: "campo-tienda__control", id: "sNumero", type: "number",
            min: "1", inputmode: "numeric", required: "required"
        });

        const email = crear("input", {
            clase: "campo-tienda__control", id: "sEmail", type: "email",
            autocomplete: "email", required: "required"
        });

        const boton = crear("button", {
            clase: "ep-boton ep-boton--primario", type: "submit", texto: "Ver mi pedido"
        });

        const form = crear("form", {
            style: "display:grid;gap:14px;max-width:420px;margin:24px auto 0"
        }, [
            campo("Número de pedido", numero),
            campo("Email de la compra", email),
            aviso && crear("p", { clase: "campo-tienda__pista", texto: aviso }),
            boton
        ]);

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            boton.disabled = true;
            try {
                const pedido = await EP.api.post("/api/public/pedidos/seguimiento", {
                    numero: numero.value.trim(),
                    email: email.value.trim()
                }, { redirigirEn401: false });
                resultado(pedido, config);
            } catch (falla) {
                reemplazar(principal, pagina(config, formulario(config, falla.message)));
            }
        });

        return form;
    }


    function pagina(config, contenido) {
        return crear("div", { clase: "contenido-pagina" }, [
            crear("h1", { clase: "contenido-pagina__titulo", texto: "Seguir mi pedido" }),
            crear("p", {
                clase: "contenido-pagina__subtitulo",
                texto: "Ingresá el número que te dimos al confirmar la compra y el email que usaste."
            }),
            contenido
        ]);
    }


    function resultado(pedido, config) {

        const precio = (valor) => {
            try {
                return new Intl.NumberFormat("es-AR", {
                    style: "currency", currency: config.moneda.codigo, minimumFractionDigits: 2
                }).format(Number(valor) || 0);
            } catch {
                return `${config.moneda.simbolo} ${Number(valor).toFixed(2)}`;
            }
        };

        EP.tienda.aplicarSeo(config, { titulo: `Pedido #${pedido.numero}` });

        reemplazar(principal, pagina(config, crear("div", { clase: "resumen", style: "max-width:520px;margin:24px auto 0" }, [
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
            ]),
            crear("p", {
                clase: "campo-tienda__pista",
                style: "margin-top:16px",
                texto: "¿Tenés alguna duda sobre la entrega? Escribinos desde Contacto."
            }),
            crear("a", {
                clase: "ep-boton ep-boton--secundario", href: "/seguimiento",
                style: "margin-top:16px;display:inline-block", texto: "Buscar otro pedido"
            })
        ])));
    }


    (async () => {
        const config = await EP.tienda.iniciar({ seccion: null });
        EP.tienda.aplicarSeo(config, { titulo: "Seguir mi pedido" });
        reemplazar(principal, pagina(config, formulario(config)));
    })();

})();
