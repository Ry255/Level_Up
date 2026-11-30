package com.example.Evalucacion3.ApiUsuarios.dto;

import com.example.Evalucacion3.ApiUsuarios.model.EstadoBoleta;
import jakarta.validation.constraints.NotNull;

/** Cuerpo de PUT /v1/boletas/{id}: solo se puede pasar de EMITIDA a ENTREGADA. */
public record BoletaUpdateRequest(
        @NotNull(message = "El estado es obligatorio")
        EstadoBoleta estado) {
}