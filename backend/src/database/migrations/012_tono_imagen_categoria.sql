-- =====================================================
-- TONO DE LA IMAGEN DE CADA CATEGORIA
--
-- Indica si la imagen es clara u oscura en la zona donde va
-- el texto, para que la tienda elija el color de la letra.
--
--   claro   -> texto oscuro sobre la imagen
--   oscuro  -> texto blanco sobre la imagen
--   NULL    -> sin dato (categorias anteriores): texto blanco,
--              como hasta ahora
-- =====================================================

ALTER TABLE categorias
    ADD COLUMN tono_imagen TEXT
        CHECK (tono_imagen IS NULL OR tono_imagen IN ('claro', 'oscuro'));
