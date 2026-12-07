// =====================================================
// TONO DE UNA IMAGEN
//
// Dice si la franja de abajo de una imagen es clara u oscura,
// que es donde suele ir el texto. Asi la tienda elige el color
// de la letra: oscura sobre imagen clara, blanca sobre oscura.
//
// Corre en el navegador de quien administra: la imagen no se
// manda a ningun servicio para esto.
// =====================================================

window.EP = window.EP || {};

(function () {

    // Devuelve "claro" u "oscuro". Acepta un File, un Blob o una URL
    // del mismo origen (o de un servidor que permita leerla).
    async function deImagen(origen) {

        const mapa = await createImageBitmap(origen);

        const ancho = 48;
        const alto = Math.max(1, Math.round(mapa.height * ancho / mapa.width));

        const lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;

        const ctx = lienzo.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(mapa, 0, 0, ancho, alto);
        mapa.close?.();

        const desde = Math.floor(alto * 0.6);
        const pixeles = ctx.getImageData(0, desde, ancho, alto - desde).data;

        let suma = 0;
        let cuenta = 0;

        for (let i = 0; i < pixeles.length; i += 4) {
            suma += (0.2126 * pixeles[i] + 0.7152 * pixeles[i + 1] + 0.0722 * pixeles[i + 2]) / 255;
            cuenta++;
        }

        return suma / cuenta > 0.6 ? "claro" : "oscuro";
    }

    EP.tonoImagen = { deImagen };

})();
