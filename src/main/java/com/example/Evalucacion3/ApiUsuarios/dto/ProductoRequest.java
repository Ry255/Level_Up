package com.example.Evalucacion3.ApiUsuarios.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Cuerpo de POST y PUT de productos. Precio en pesos chilenos, sin decimales. */
public record ProductoRequest(
        @NotBlank(message = "El código es obligatorio")
        @Size(max = 10, message = "El código no puede superar los 10 caracteres")
        String codigo,

        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 120, message = "El nombre no puede superar los 120 caracteres")
        String nombre,

        @Size(max = 500, message = "La descripción no puede superar los 500 caracteres")
        String descripcion,

        @NotNull(message = "El precio es obligatorio")
        @Min(value = 1, message = "El precio debe ser mayor a 0")
        Integer precio,

        @NotNull(message = "El stock es obligatorio")
        @Min(value = 0, message = "El stock no puede ser negativo")
        Integer stock,

        @Size(max = 255, message = "La imagen no puede superar los 255 caracteres")
        String imagen,

        @NotNull(message = "La categoría es obligatoria")
        Long categoriaId) {
}