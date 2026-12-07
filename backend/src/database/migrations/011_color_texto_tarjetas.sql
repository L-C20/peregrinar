-- =====================================================
-- COLOR DEL TEXTO DE LAS TARJETAS DE PRODUCTO
--
-- Hasta ahora el nombre y la categoría de cada producto
-- heredaban el color del texto general. Este campo le da al
-- cliente control propio sobre esas letras.
--
-- Se rellena con el color del texto actual para que ninguna
-- tienda cambie de aspecto al migrar.
-- =====================================================

ALTER TABLE configuracion_apariencia
    ADD COLUMN color_tarjeta_texto TEXT NOT NULL DEFAULT '#1F2937'
        CHECK (color_tarjeta_texto ~* '^#[0-9a-f]{6}$');

UPDATE configuracion_apariencia
   SET color_tarjeta_texto = color_texto;
