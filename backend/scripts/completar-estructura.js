// =====================================================
// COMPLETAR LA ESTRUCTURA DE TIENDAS EXISTENTES
//
//   npm run completar-estructura
//
// Agrega a cada tienda la estructura base (páginas, preguntas
// frecuentes y galería) si todavía no la tiene. Es aditivo:
// no cambia ni borra nada de lo que la tienda ya tiene, así que
// puede correrse varias veces sin problema.
//
// Las tiendas nuevas ya nacen con esta estructura (crearTenant).
// Este comando es para las que se crearon antes.
//
// Editorial Peregrinar queda excluida: su contenido es propio y
// no se toca desde este comando.
// =====================================================

const { pool, transaccion } = require("../src/database/connection");
const { completarContenidoBase } = require("../src/services/tenants");
const { linea, ok, error } = require("./_argumentos");

const EXCLUIDAS = ["editorial-peregrinar"];


async function principal() {

    const { rows: tiendas } = await pool.query(
        "SELECT id, nombre, slug FROM tenants WHERE slug <> ALL($1) ORDER BY created_at",
        [EXCLUIDAS]
    );

    if (tiendas.length === 0) {
        linea("No hay tiendas cargadas.");
        return;
    }

    for (const tienda of tiendas) {
        await transaccion((cliente) => completarContenidoBase(cliente, tienda));
        ok(`${tienda.nombre} (${tienda.slug}): estructura verificada`);
    }

    linea();
    linea(`${tiendas.length} tienda(s) revisadas.`);
}


principal()
    .catch((falla) => {
        linea();
        error(falla.message);
        linea();
        process.exitCode = 1;
    })
    .finally(() => pool.end());
