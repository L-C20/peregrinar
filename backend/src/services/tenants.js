// =====================================================
// SERVICIO · CREAR UNA TIENDA
//
// Crear un tenant no es insertar una fila: una tienda recien
// creada necesita ademas sus modulos, sus tres tablas de
// configuracion y sus medios de pago, o el panel abre con
// pantallas vacias y errores.
//
// Esta funcion es la unica que sabe todo eso, y la usan por
// igual el seed inicial y el script crear-tenant. Asi la
// tienda numero 12 nace igual que la primera.
//
// Recibe el cliente de una transaccion: si algo falla, no
// queda una tienda a medio crear.
// =====================================================

const { errores } = require("../utils/errores");


// Lo que trae una tienda nueva. Los que estan en false son
// funcionalidades que todavia no se implementaron o que se
// habilitan segun el plan.
const MODULOS = [
    ["catalogo", true],
    ["carrito", true],
    ["pedidos", true],
    ["galeria", true],
    ["promociones", false],
    ["insumos", false],
    ["blog", false]
];


const MEDIOS_PAGO = [
    {
        tipo: "efectivo",
        nombre: "Efectivo",
        instrucciones: "Se abona al retirar el pedido.",
        orden: 0
    },
    {
        tipo: "transferencia",
        nombre: "Transferencia bancaria",
        instrucciones: "Te enviamos los datos de la cuenta al confirmar el pedido.",
        orden: 1
    }
];


// Contenido que trae toda tienda nueva: las mismas secciones que
// Editorial Peregrinar (dos paginas de texto, preguntas frecuentes
// y una galeria), con textos neutros que cada tienda edita desde
// el panel. Los productos y las categorias no se copian: son de
// cada negocio.
function contenidoBase(nombreTienda) {
    return {
        paginas: [
            {
                clave: "nosotros",
                titulo: "Nosotros",
                subtitulo: "Quiénes somos",
                contenido:
                    `<p>Contá aquí la historia y la misión de ${nombreTienda}.</p>` +
                    "<p>Este texto se edita desde el panel, en la sección Contenido.</p>"
            },
            {
                clave: "trabajos-personalizados",
                titulo: "Trabajos personalizados",
                subtitulo: "A medida",
                contenido:
                    "<p>Describí los trabajos personalizados que podés realizar.</p>" +
                    "<p>Invitá a tus clientes a escribirte para pedir un presupuesto.</p>"
            },
            {
                clave: "privacidad",
                titulo: "Privacidad y cookies",
                subtitulo: "Cómo cuidamos tus datos",
                contenido:
                    `<p>${nombreTienda} pide solo los datos necesarios para atender tu compra: ` +
                    "nombre, email, teléfono y, si corresponde, dirección de envío.</p>" +
                    "<p>Los usamos únicamente para gestionar tus pedidos y contactarte por ellos. " +
                    "No los vendemos ni los compartimos con terceros con fines publicitarios.</p>" +
                    "<h3>Cookies</h3>" +
                    "<p>Usamos cookies técnicas para recordar la tienda que estás viendo y el carrito " +
                    "en tu navegador. No usamos cookies de publicidad.</p>" +
                    "<h3>Seguridad</h3>" +
                    "<p>La tienda funciona con conexión cifrada (HTTPS). Para comprar no necesitás " +
                    "crear una contraseña, y los datos de pago se procesan por el medio de pago que elijas.</p>" +
                    "<p>Completá aquí cómo podés pedir la baja o la corrección de tus datos.</p>"
            },
            {
                clave: "terminos",
                titulo: "Términos y condiciones",
                subtitulo: "Condiciones de compra",
                contenido:
                    "<p>Completá aquí las condiciones de compra de la tienda: " +
                    "precios, formas de pago, envíos, cambios y devoluciones.</p>" +
                    "<p>Al realizar un pedido, el cliente acepta estas condiciones.</p>"
            }
        ],
        faq: [
            { pregunta: "¿Hacen envíos?",
              respuesta: "Completá aquí los datos de envío de la tienda." },
            { pregunta: "¿Qué formas de pago aceptan?",
              respuesta: "Completá aquí las formas de pago disponibles." },
            { pregunta: "¿Puedo retirar el pedido personalmente?",
              respuesta: "Completá aquí los datos y horarios de retiro." }
        ],
        galerias: [
            { nombre: "Trabajos realizados", slug: "trabajos-realizados", orden: 0,
              descripcion: "Algunos de los trabajos que hicimos" }
        ]
    };
}


// Agrega el contenido que falte. Nunca pisa lo que la tienda ya
// tiene: las paginas y galerias se saltean si la clave o el slug
// ya existen, y las preguntas solo se cargan si no hay ninguna.
async function insertarContenido(cliente, tenantId, { paginas = [], faq = [], galerias = [] }) {

    const { rows: [{ cantidad }] } = await cliente.query(
        "SELECT COUNT(*)::int AS cantidad FROM faq WHERE tenant_id = $1",
        [tenantId]
    );

    if (cantidad === 0) {
        let orden = 0;
        for (const item of faq) {
            await cliente.query(
                `INSERT INTO faq (tenant_id, pregunta, respuesta, orden)
                 VALUES ($1, $2, $3, $4)`,
                [tenantId, item.pregunta, item.respuesta, orden++]
            );
        }
    }

    for (const pagina of paginas) {
        await cliente.query(
            `INSERT INTO paginas_contenido (tenant_id, clave, titulo, subtitulo, contenido)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (tenant_id, clave) DO NOTHING`,
            [tenantId, pagina.clave, pagina.titulo, pagina.subtitulo, pagina.contenido]
        );
    }

    for (const galeria of galerias) {
        await cliente.query(
            `INSERT INTO galerias (tenant_id, nombre, slug, descripcion, orden)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (tenant_id, slug) DO NOTHING`,
            [tenantId, galeria.nombre, galeria.slug, galeria.descripcion, galeria.orden]
        );
    }
}


// Para tiendas que ya existen (creadas antes de esta estructura).
async function completarContenidoBase(cliente, tenant) {
    await insertarContenido(cliente, tenant.id, contenidoBase(tenant.nombre));
}


const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DOMINIO = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/;


// -----------------------------------------------------
// INSERT A PARTIR DE UN OBJETO
// Evita repetir la lista de columnas en cada tabla de
// configuracion, que tienen entre 12 y 25 campos.
// -----------------------------------------------------

async function insertarConfiguracion(cliente, tabla, tenantId, valores) {

    const campos = Object.keys(valores).filter(
        campo => valores[campo] !== undefined
    );

    if (campos.length === 0) {
        await cliente.query(
            `INSERT INTO ${tabla} (tenant_id) VALUES ($1)`,
            [tenantId]
        );
        return;
    }

    const marcadores = campos.map((_, i) => `$${i + 2}`).join(", ");

    await cliente.query(
        `INSERT INTO ${tabla} (tenant_id, ${campos.join(", ")})
         VALUES ($1, ${marcadores})`,
        [tenantId, ...campos.map(campo => valores[campo])]
    );
}


// -----------------------------------------------------
// CREAR
// -----------------------------------------------------

async function crearTenant(cliente, {
    nombre,
    slug,
    plan = "basico",
    dominios = [],
    modulos = null,
    apariencia = {},
    sitio = {},
    contacto = {},
    mediosPago = MEDIOS_PAGO,
    contenido = null
}) {

    // ---------- VALIDACION ----------

    if (!nombre || !String(nombre).trim()) {
        throw errores.solicitudInvalida("La tienda necesita un nombre");
    }

    if (!SLUG.test(String(slug || ""))) {
        throw errores.solicitudInvalida(
            'El identificador debe ser en minúsculas y con guiones, por ejemplo "libreria-central"'
        );
    }

    for (const dominio of dominios) {
        if (!DOMINIO.test(String(dominio).toLowerCase())) {
            throw errores.solicitudInvalida(`Dominio inválido: ${dominio}`);
        }
    }


    // ---------- TENANT ----------

    const tenant = (await cliente.query(
        `INSERT INTO tenants (nombre, slug, plan)
         VALUES ($1, $2, $3)
         RETURNING id, nombre, slug, estado, plan, created_at`,
        [String(nombre).trim(), slug, plan]
    )).rows[0];


    // ---------- DOMINIOS ----------

    for (const [indice, dominio] of dominios.entries()) {
        await cliente.query(
            `INSERT INTO tenant_dominios (tenant_id, dominio, principal)
             VALUES ($1, $2, $3)`,
            [tenant.id, String(dominio).toLowerCase(), indice === 0]
        );
    }


    // ---------- MODULOS ----------

    const lista = modulos
        ? MODULOS.map(([nombreModulo, porDefecto]) => [
            nombreModulo,
            modulos[nombreModulo] ?? porDefecto
          ])
        : MODULOS;

    for (const [nombreModulo, activo] of lista) {
        await cliente.query(
            `INSERT INTO tenant_modulos (tenant_id, modulo, activo)
             VALUES ($1, $2, $3)`,
            [tenant.id, nombreModulo, activo]
        );
    }


    // ---------- CONFIGURACION ----------
    // Lo que no se indique queda con los valores por defecto
    // de la migracion 005, que son los mismos que tokens.css.

    // El texto de los productos arranca igual que el texto general.
    await insertarConfiguracion(cliente, "configuracion_apariencia", tenant.id, {
        nombre_tienda: tenant.nombre,
        color_tarjeta_texto: apariencia.color_texto,
        ...apariencia
    });

    await insertarConfiguracion(cliente, "configuracion_sitio", tenant.id, sitio);

    await insertarConfiguracion(cliente, "configuracion_contacto", tenant.id, contacto);


    // ---------- MEDIOS DE PAGO ----------

    for (const medio of mediosPago) {
        await cliente.query(
            `INSERT INTO medios_pago (tenant_id, tipo, nombre, instrucciones, orden)
             VALUES ($1, $2, $3, $4, $5)`,
            [tenant.id, medio.tipo, medio.nombre, medio.instrucciones, medio.orden]
        );
    }


    // ---------- CONTENIDO ----------
    // Por defecto, la misma estructura para todas las tiendas.
    // El seed de Editorial pasa sus propios textos.

    await insertarContenido(
        cliente,
        tenant.id,
        contenido || contenidoBase(tenant.nombre)
    );


    return tenant;
}


module.exports = {
    crearTenant, completarContenidoBase, contenidoBase, MODULOS, MEDIOS_PAGO
};
