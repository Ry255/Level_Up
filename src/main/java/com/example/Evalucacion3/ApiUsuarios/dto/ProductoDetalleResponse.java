package com.example.Evalucacion3.ApiUsuarios.dto;

import com.example.Evalucacion3.ApiUsuarios.model.Producto;

/** Respuesta v2: la categoría va anidada como objeto. */
public record ProductoDetalleResponse(
        Long id,
        String codigo,
        String nombre,
        String descripcion,
        int precio,
        int stock,
        String imagen,
        boolean activo,
        CategoriaResponse categoria) {

    public static ProductoDetalleResponse desde(Producto p) {
        return new ProductoDetalleResponse(p.getId(), p.getCodigo(), p.getNombre(), p.getDescripcion(), p.getPrecio(),
                p.getStock(), p.getImagen(), p.isActivo(), CategoriaResponse.desde(p.getCategoria()));
    }
}