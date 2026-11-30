package com.example.Evalucacion3.ApiUsuarios.dto;

import com.example.Evalucacion3.ApiUsuarios.model.Boleta;
import com.example.Evalucacion3.ApiUsuarios.model.EstadoBoleta;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Respuesta de boleta. En v1 "detalles" va null (se pide aparte en /v1/boletas/{id}/detalles);
 * en v2 va con las lineas anidadas.
 */
public record BoletaResponse(
        Long id,
        LocalDateTime fecha,
        Long usuarioId,
        String usuarioEmail,
        int subtotal,
        int descuento,
        int total,
        EstadoBoleta estado,
        List<DetalleBoletaResponse> detalles) {

    public static BoletaResponse resumen(Boleta b) {
        return crear(b, null);
    }

    public static BoletaResponse conDetalles(Boleta b) {
        return crear(b, b.getDetalles().stream().map(DetalleBoletaResponse::desde).toList());
    }

    private static BoletaResponse crear(Boleta b, List<DetalleBoletaResponse> detalles) {
        return new BoletaResponse(b.getId(), b.getFecha(), b.getUsuario().getId(), b.getUsuario().getEmail(),
                b.getSubtotal(), b.getDescuento(), b.getTotal(), b.getEstado(), detalles);
    }
}