package com.example.Evalucacion3.ApiUsuarios.dto;

import com.example.Evalucacion3.ApiUsuarios.model.Producto;

/** Respuesta v1: la categoría va como id y nombre (plana). */
public record ProductoResponse(
        Long id,
        String codigo,
        String nombre,
        String descripcion,
        int precio,
        int stock,
        String imagen,
        boolean activo,
        Long categoriaId,
        String categoriaNombre) {

    public static ProductoResponse desde(Producto p) {
        return new ProductoResponse(p.getId(), p.getCodigo(), p.getNombre(), p.getDescripcion(), p.getPrecio(),
                p.getStock(), p.getImagen(), p.isActivo(), p.getCategoria().getId(), p.getCategoria().getNombre());
    }
}