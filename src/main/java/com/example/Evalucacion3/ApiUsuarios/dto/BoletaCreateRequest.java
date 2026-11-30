package com.example.Evalucacion3.ApiUsuarios.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** Cuerpo de POST /v1/boletas. El precio NO viene del cliente: lo toma el servidor desde PRODUCTO (RN01). */
public record BoletaCreateRequest(
        @NotEmpty(message = "La boleta debe tener al menos un producto")
        @Valid
        List<Item> items) {

    public record Item(
            @NotNull(message = "productoId es obligatorio")
            Long productoId,

            @Min(value = 1, message = "La cantidad debe ser al menos 1")
            int cantidad) {
    }
}