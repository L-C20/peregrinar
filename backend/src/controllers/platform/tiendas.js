// =====================================================
// CONTROLADOR DE PLATAFORMA · TIENDAS
//
// Solo el superadmin llega acá (lo garantiza la ruta).
// Crear una tienda usa el mismo servicio que el script
// crear-tenant: tienda, modulos, configuracion, medios de
// pago y primer administrador, todo en una transaccion.
// =====================================================

const { transaccion } = require("../../database/connection");
const { exito, creado } = require("../../utils/respuesta");
const { errores } = require("../../utils/errores");
const validar = require("../../utils/validar");
const tenants = require("../../repositories/tenants");
const { crearTenant } = require("../../services/tenants");
const { crearUsuario } = require("../../services/usuarios");


const ESTADOS = ["activo", "suspendido", "inactivo"];


// GET /api/platform/tiendas
async function listar(req, res) {
    return exito(res, await tenants.listarTodas());
}


// POST /api/platform/tiendas
async function crear(req, res) {

    const nombre = validar.texto(req.body.nombre, {
        campo: "el nombre de la tienda", requerido: true, max: 120
    });

    const slug = validar.texto(req.body.slug, {
        campo: "el identificador", requerido: true, max: 60
    }).toLowerCase();

    const dominio = validar.texto(req.body.dominio, {
        campo: "el dominio", max: 255
    });

    const adminNombre = validar.texto(req.body.admin_nombre, {
        campo: "el nombre del administrador", max: 120
    }) || "Administrador";

    const adminEmail = validar.texto(req.body.admin_email, {
        campo: "el email del administrador", requerido: true, max: 160
    });

    // Si no se escribe, se genera una y se muestra una sola vez.
    const adminPassword = validar.texto(req.body.admin_password, {
        campo: "la contraseña", max: 200
    }) || null;

    let resultado;

    try {
        resultado = await transaccion(async (cliente) => {

            const tenant = await crearTenant(cliente, {
                nombre,
                slug,
                dominios: dominio ? [dominio.toLowerCase()] : []
            });

            const credenciales = await crearUsuario({
                cliente,
                tenantId: tenant.id,
                nombre: adminNombre,
                email: adminEmail,
                rol: "admin",
                password: adminPassword
            });

            return { tenant, credenciales };
        });

    } catch (falla) {

        // 23505 = unique_violation: ya hay una tienda con ese
        // slug o dominio. Se dice, en vez de un 500 generico.
        if (falla.code === "23505") {
            throw errores.conflicto(
                "Ya existe una tienda con ese identificador o dominio, o un usuario con ese email"
            );
        }

        throw falla;
    }

    tenants.olvidar(resultado.tenant);

    return creado(res, {
        tienda: resultado.tenant,
        administrador: {
            email: resultado.credenciales.usuario.email,
            password: resultado.credenciales.password,
            generada: resultado.credenciales.generada
        },
        mensaje: `Se creó la tienda "${resultado.tenant.nombre}"`
    });
}


// PATCH /api/platform/tiendas/:id/estado
// Suspendida: la tienda publica deja de atender. Inactiva: lo mismo,
// pensado para dar de baja sin borrar datos.
async function cambiarEstado(req, res) {

    const id = validar.uuid(req.params.id, { campo: "la tienda" });

    const estado = validar.opcion(req.body.estado, ESTADOS, {
        campo: "el estado"
    });

    if (!estado) throw errores.solicitudInvalida("Elegí un estado válido");

    const tienda = await tenants.cambiarEstado(id, estado);

    if (!tienda) throw errores.noEncontrado("Esa tienda no existe");

    tenants.olvidar(tienda);

    return exito(res, {
        tienda,
        mensaje: estado === "activo"
            ? `"${tienda.nombre}" volvió a estar activa`
            : `"${tienda.nombre}" quedó ${estado}`
    });
}


module.exports = { listar, crear, cambiarEstado };
