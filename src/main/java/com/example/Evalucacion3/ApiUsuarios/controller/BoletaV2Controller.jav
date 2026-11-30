package com.example.Evalucacion3.ApiUsuarios.controller;

import com.example.Evalucacion3.ApiUsuarios.dto.BoletaResponse;
import com.example.Evalucacion3.ApiUsuarios.dto.PaginaResponse;
import com.example.Evalucacion3.ApiUsuarios.model.EstadoBoleta;
import com.example.Evalucacion3.ApiUsuarios.service.BoletaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** Boletas v2: lista paginada con filtros y detalle con las líneas anidadas. Administrador o Vendedor. */
@RestController
@RequestMapping("/v2/boletas")
@Tag(name = "Boletas v2", description = "Boletas con paginación, filtros y detalle anidado")
public class BoletaV2Controller {

    private final BoletaService boletaService;

    public BoletaV2Controller(BoletaService boletaService) {
        this.boletaService = boletaService;
    }

    @GetMapping
    @Operation(summary = "Lista boletas con paginación, orden y filtros opcionales")
    @ApiResponse(responseCode = "200", description = "Página de boletas")
    @ApiResponse(responseCode = "400", description = "Parámetro inválido (page, size, sort o fechas)")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    public PaginaResponse<BoletaResponse> listar(
            @Parameter(description = "Número de página, desde 0") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Tamaño de página (1 a 50)") @RequestParam(defaultValue = "10") int size,
            @Parameter(description = "Orden: campo,asc|desc. Campos: id, fecha, subtotal, total, estado")
            @RequestParam(defaultValue = "fecha,desc") String sort,
            @Parameter(description = "Filtra por estado") @RequestParam(required = false) EstadoBoleta estado,
            @Parameter(description = "Filtra por id de usuario") @RequestParam(required = false) Long usuarioId,
            @Parameter(description = "Desde (yyyy-MM-dd)")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @Parameter(description = "Hasta (yyyy-MM-dd)")
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return PaginaResponse.desde(
                boletaService.buscar(estado, usuarioId, desde, hasta, page, size, sort),
                BoletaResponse::resumen);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene una boleta con sus líneas anidadas")
    @ApiResponse(responseCode = "200", description = "Boleta con detalle")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la boleta")
    public BoletaResponse obtener(@PathVariable Long id) {
        return BoletaResponse.conDetalles(boletaService.obtener(id));
    }
}