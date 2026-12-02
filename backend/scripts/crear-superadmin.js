// =====================================================
// CREAR EL SUPERADMIN DE LA PLATAFORMA
//
//   npm run crear-superadmin -- --nombre "Lucas" --email tu@email.com
//
// El superadmin no pertenece a ninguna tienda. Entra al panel
// en /plataforma y da de alta y de baja las tiendas.
//
// La contraseña se genera al azar y se muestra una sola vez.
// Se puede fijar con --password, pero queda en el historial.
// =====================================================

const { pool } = require("../src/database/connection");
const { crearUsuario } = require("../src/services/usuarios");

const {
    leerArgumentos, linea, ok, error,
    mostrarCredenciales, explicarFalla
} = require("./_argumentos");


function ayuda() {
    linea();
    linea("  Crear el superadmin de la plataforma");
    linea();
    linea("    npm run crear-superadmin -- --nombre \"Lucas\" --email tu@email.com");
    linea();
    linea("  Obligatorios:");
    linea("    --email       Email con el que se entra al panel de plataforma");
    linea();
    linea("  Opcionales:");
    linea("    --nombre      \"Superadmin\" por defecto");
    linea("    --password    Si no se indica, se genera una al azar");
    linea();
}


async function principal() {

    const args = leerArgumentos();

    if (args.ayuda || args.help || args.h) {
        ayuda();
        return;
    }

    if (!args.email || args.email === true) {
        error("Falta --email");
        ayuda();
        process.exit(1);
    }

    const credenciales = await crearUsuario({
        tenantId: null,
        nombre: args.nombre && args.nombre !== true ? args.nombre : "Superadmin",
        email: args.email,
        rol: "superadmin",
        password: args.password && args.password !== true ? args.password : null
    });

    ok(`Superadmin ${credenciales.usuario.email} creado`);

    mostrarCredenciales({
        titulo: "ACCESO AL PANEL DE PLATAFORMA (/plataforma)",
        email: credenciales.usuario.email,
        password: credenciales.password,
        generada: credenciales.generada
    });
}


principal()
    .catch((falla) => {
        linea();
        error(explicarFalla(falla));
        linea();
        process.exitCode = 1;
    })
    .finally(() => pool.end());
