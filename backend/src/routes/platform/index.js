// =====================================================
// RUTAS DE PLATAFORMA · SOLO SUPERADMIN
//
// Crear tiendas, darlas de baja, ver el estado general.
// Es el unico lugar donde se trabaja por encima de un
// tenant, y por eso esta cerrado a un solo rol.
//
// Panel en /plataforma. Los scripts siguen sirviendo como
// alternativa desde la consola:
//
//   npm run crear-tenant  -- --nombre "..." --slug ...
//   npm run crear-usuario -- --tenant ... --email ...
// =====================================================

const express = require("express");

const { autenticar } = require("../../middleware/auth");
const { requireRol } = require("../../middleware/roles");
const tiendas = require("../../controllers/platform/tiendas");


const router = express.Router();


router.use(autenticar);
router.use(requireRol("superadmin"));


// ---------- TIENDAS ----------

router.get("/tiendas", tiendas.listar);

router.post("/tiendas", tiendas.crear);

router.patch("/tiendas/:id/estado", tiendas.cambiarEstado);


module.exports = router;
