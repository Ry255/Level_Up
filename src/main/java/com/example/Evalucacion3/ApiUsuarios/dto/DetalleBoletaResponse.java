package com.example.Evalucacion3.ApiUsuarios.dto;

import com.example.Evalucacion3.ApiUsuarios.model.DetalleBoleta;

public record DetalleBoletaResponse(
        Long id,
        Long productoId,
        String productoNombre,
        int cantidad,
        int precioUnitario,
        int subtotal) {

    public static DetalleBoletaResponse desde(DetalleBoleta d) {
        return new DetalleBoletaResponse(d.getId(), d.getProducto().getId(), d.getProducto().getNombre(),
                d.getCantidad(), d.getPrecioUnitario(), d.getSubtotal());
    }
}