// =====================================================
// PANEL DE PLATAFORMA · ALTA Y BAJA DE TIENDAS
//
// Solo para el superadmin. El backend lo exige igual; esta
// pantalla solo evita mostrar algo que no va a funcionar.
// =====================================================

(function () {

    const { crear, reemplazar, icono } = EP.dom;

    const panel = document.getElementById("panel");
    const btnNueva = document.getElementById("btnNueva");
    const btnSalir = document.getElementById("btnSalir");

    let tiendas = [];
    let formularioAbierto = false;


    // Pasa "Librería Central" a "libreria-central".
    function identificadorDe(texto) {
        return texto
            .normalize("NFD").replace(/[̀-ͯ]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    }


    // -------------------------------------------------
    // LISTADO
    // -------------------------------------------------

    function filaDeTienda(tienda) {

        const activa = tienda.estado === "activo";

        return crear("tr", {}, [
            crear("td", {}, [
                crear("div", { clase: "celda-producto__nombre", texto: tienda.nombre }),
                crear("div", { clase: "celda-producto__meta", texto: tienda.slug })
            ]),
            crear("td", { texto: tienda.dominio || "Sin dominio propio" }),
            crear("td", { texto: tienda.plan }),
            crear("td", {}, [
                crear("span", {
                    clase: "etiqueta " + (activa ? "etiqueta--activo" : "etiqueta--inactivo"),
                    texto: tienda.estado
                })
            ]),
            crear("td", { clase: "tabla__acciones" }, [
                crear("button", {
                    clase: "boton boton--fantasma" + (activa ? " es-peligro" : ""),
                    type: "button",
                    texto: activa ? "Dar de baja" : "Activar",
                    onClick: (evento) => cambiarEstado(tienda, activa ? "inactivo" : "activo", evento.currentTarget)
                })
            ])
        ]);
    }


    function listado() {

        if (tiendas.length === 0) {
            return crear("div", { clase: "vacio" }, [
                crear("div", { clase: "vacio__icono" }, [icono("tienda")]),
                crear("h3", { clase: "vacio__titulo", texto: "Todavía no hay tiendas" }),
                crear("p", { clase: "vacio__texto", texto: "Creá la primera con el botón Nueva tienda." })
            ]);
        }

        return crear("div", { clase: "tabla-scroll" }, [
            crear("table", { clase: "tabla" }, [
                crear("thead", {}, [
                    crear("tr", {}, [
                        crear("th", { texto: "Tienda" }),
                        crear("th", { texto: "Dominio" }),
                        crear("th", { texto: "Plan" }),
                        crear("th", { texto: "Estado" }),
                        crear("th", { estilo: "text-align:right", texto: "Acciones" })
                    ])
                ]),
                crear("tbody", {}, tiendas.map(filaDeTienda))
            ])
        ]);
    }


    function dibujarListado() {
        reemplazar(panel, formularioAbierto ? formulario() : null, listado());
    }


    // -------------------------------------------------
    // ALTA
    // -------------------------------------------------

    function campo(etiqueta, control, pista = null) {
        return crear("div", { clase: "campo" }, [
            crear("label", { clase: "campo__etiqueta", for: control.id }, [etiqueta]),
            pista && crear("span", { clase: "campo__pista", texto: pista }),
            control
        ]);
    }

    function entrada(id, extra = {}) {
        return crear("input", { clase: "control", id, name: id, type: "text", ...extra });
    }


    function formulario() {

        const nombre = entrada("nombre", { maxlength: "120", required: true, placeholder: "Librería Central" });
        const slug = entrada("slug", { maxlength: "60", required: true, placeholder: "libreria-central" });
        const dominio = entrada("dominio", { maxlength: "255", placeholder: "libreriacentral.com" });
        const adminNombre = entrada("admin_nombre", { maxlength: "120", placeholder: "Ana Pérez" });
        const adminEmail = entrada("admin_email", { maxlength: "160", type: "email", required: true });
        const adminPassword = entrada("admin_password", {
            maxlength: "200", type: "password", autocomplete: "new-password"
        });

        // El identificador se sugiere solo, pero se puede corregir.
        let slugEditado = false;
        slug.addEventListener("input", () => { slugEditado = true; });
        nombre.addEventListener("input", () => {
            if (!slugEditado) slug.value = identificadorDe(nombre.value);
        });

        const boton = crear("button", {
            clase: "boton boton--primario", type: "submit", texto: "Crear tienda"
        });

        const form = crear("form", { novalidate: true, clase: "tarjeta" }, [
            crear("div", { clase: "tarjeta__encabezado" }, [
                crear("h3", { clase: "tarjeta__titulo", texto: "Nueva tienda" })
            ]),
            crear("div", { clase: "tarjeta__cuerpo" }, [
                campo("Nombre de la tienda", nombre),
                campo("Identificador", slug, "Solo minúsculas, números y guiones."),
                campo("Dominio propio", dominio, "Opcional. Ej: libreriacentral.com (sin https://)."),
                campo("Nombre del administrador", adminNombre, "Si lo dejás vacío queda \"Administrador\"."),
                campo("Email del administrador", adminEmail),
                campo("Contraseña del administrador", adminPassword,
                      "Dejala vacía para que se genere una al azar. Se muestra una sola vez.")
            ]),
            crear("div", { clase: "tarjeta__pie" }, [
                crear("button", {
                    clase: "boton boton--suave", type: "button", texto: "Cancelar",
                    onClick: () => { formularioAbierto = false; dibujarListado(); }
                }),
                boton
            ])
        ]);

        form.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            await EP.util.ocupado(boton, () => crearTienda(form), "Creando…");
        });

        return form;
    }


    async function crearTienda(form) {

        const datos = {
            nombre: form.elements.nombre.value,
            slug: form.elements.slug.value,
            dominio: form.elements.dominio.value,
            admin_nombre: form.elements.admin_nombre.value,
            admin_email: form.elements.admin_email.value,
            admin_password: form.elements.admin_password.value
        };

        try {
            const respuesta = await EP.api.post("/api/platform/tiendas", datos);

            formularioAbierto = false;
            EP.notificar.exito(respuesta.mensaje);
            tiendas = [respuesta.tienda, ...tiendas];
            dibujarListado();
            mostrarAcceso(respuesta);

        } catch (error) {
            EP.notificar.error(error.message);
        }
    }


    // Datos de acceso del administrador nuevo. Si la contraseña se
    // generó, es la única vez que se ve: queda en pantalla hasta que
    // el superadmin la cierre.
    function mostrarAcceso(respuesta) {

        const { administrador, tienda } = respuesta;

        const caja = crear("div", { clase: "tarjeta", id: "acceso" }, [
            crear("div", { clase: "tarjeta__encabezado" }, [
                crear("h3", { clase: "tarjeta__titulo", texto: "Acceso del administrador de " + tienda.nombre })
            ]),
            crear("div", { clase: "tarjeta__cuerpo" }, [
                crear("p", { clase: "campo__pista", texto: "Email: " + administrador.email }),
                administrador.generada
                    ? crear("p", { clase: "campo__pista",
                                   texto: "Contraseña: " + administrador.password +
                                          " (guardala ahora, no se vuelve a mostrar)" })
                    : crear("p", { clase: "campo__pista", texto: "Contraseña: la que escribiste." })
            ]),
            crear("div", { clase: "tarjeta__pie" }, [
                crear("button", {
                    clase: "boton boton--suave", type: "button", texto: "Cerrar",
                    onClick: () => caja.remove()
                })
            ])
        ]);

        panel.prepend(caja);
    }


    // -------------------------------------------------
    // ESTADO
    // -------------------------------------------------

    async function cambiarEstado(tienda, estado, boton) {

        const mensajeConfirmar = estado === "inactivo"
            ? `¿Dar de baja "${tienda.nombre}"? Su tienda pública deja de atender. No se borran sus datos.`
            : `¿Activar "${tienda.nombre}" de nuevo?`;

        if (!window.confirm(mensajeConfirmar)) return;

        await EP.util.ocupado(boton, async () => {
            try {
                const respuesta = await EP.api.patch(
                    `/api/platform/tiendas/${tienda.id}/estado`, { estado }
                );

                tiendas = tiendas.map(item =>
                    item.id === tienda.id ? respuesta.tienda : item
                );

                EP.notificar.exito(respuesta.mensaje);
                dibujarListado();

            } catch (error) {
                EP.notificar.error(error.message);
            }
        }, "…");
    }


    // -------------------------------------------------
    // ARRANQUE
    // -------------------------------------------------

    btnSalir.addEventListener("click", () => EP.sesion.cerrar());

    btnNueva.addEventListener("click", () => {
        formularioAbierto = true;
        btnNueva.hidden = true;
        dibujarListado();
        document.getElementById("nombre")?.focus();
    });

    (async () => {

        if (!EP.sesion.requerir()) return;

        let usuario;

        try {
            usuario = (await EP.api.get("/api/auth/yo")).usuario;
        } catch (error) {
            if (error.estado !== 401) EP.notificar.error(error.message);
            return;
        }

        if (usuario.rol !== "superadmin") {
            reemplazar(panel, crear("div", { clase: "vacio" }, [
                crear("div", { clase: "vacio__icono" }, [icono("alerta")]),
                crear("h3", { clase: "vacio__titulo", texto: "Esta sección es solo para la plataforma" }),
                crear("p", { clase: "vacio__texto" }, [
                    "Para administrar tu tienda, entrá al ",
                    crear("a", { href: "/admin/", texto: "panel de tu tienda" }),
                    "."
                ])
            ]));
            return;
        }

        try {
            tiendas = await EP.api.get("/api/platform/tiendas");
        } catch (error) {
            EP.notificar.error(error.message);
            return;
        }

        btnNueva.hidden = false;
        dibujarListado();

    })();

})();
