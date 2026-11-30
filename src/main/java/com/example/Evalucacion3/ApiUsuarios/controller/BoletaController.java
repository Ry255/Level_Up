package com.example.Evalucacion3.ApiUsuarios.controller;

import com.example.Evalucacion3.ApiUsuarios.dto.BoletaCreateRequest;
import com.example.Evalucacion3.ApiUsuarios.dto.BoletaResponse;
import com.example.Evalucacion3.ApiUsuarios.dto.BoletaUpdateRequest;
import com.example.Evalucacion3.ApiUsuarios.dto.DetalleBoletaResponse;
import com.example.Evalucacion3.ApiUsuarios.service.BoletaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Boletas v1. Permisos (en SecurityConfig): POST = Cliente o Administrador; GET = Administrador o Vendedor;
 * PUT y DELETE = Administrador.
 */
@RestController
@RequestMapping("/v1/boletas")
@Tag(name = "Boletas", description = "Compras (boletas) y sus líneas de detalle")
public class BoletaController {

    private final BoletaService boletaService;

    public BoletaController(BoletaService boletaService) {
        this.boletaService = boletaService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Registra una compra",
            description = "El precio lo toma el servidor desde el producto. Valida stock, calcula subtotal, "
                    + "descuento Duoc (20%) y total, y descuenta el stock en una sola transacción.")
    @ApiResponse(responseCode = "201", description = "Boleta creada (incluye las líneas)")
    @ApiResponse(responseCode = "400", description = "Datos inválidos (sin productos, cantidad menor a 1)")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "Algún producto no existe o está dado de baja")
    @ApiResponse(responseCode = "409", description = "Stock insuficiente")
    public BoletaResponse crear(@Valid @RequestBody BoletaCreateRequest request, Authentication authentication) {
        return BoletaResponse.conDetalles(boletaService.crear(authentication.getName(), request));
    }

    @GetMapping
    @Operation(summary = "Lista las boletas (cabecera)")
    @ApiResponse(responseCode = "200", description = "Lista de boletas")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    public List<BoletaResponse> listar() {
        return boletaService.listar().stream().map(BoletaResponse::resumen).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene la cabecera de una boleta")
    @ApiResponse(responseCode = "200", description = "Boleta encontrada")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la boleta")
    public BoletaResponse obtener(@PathVariable Long id) {
        return BoletaResponse.resumen(boletaService.obtener(id));
    }

    @GetMapping("/{id}/detalles")
    @Operation(summary = "Lista las líneas (detalle) de una boleta")
    @ApiResponse(responseCode = "200", description = "Líneas de la boleta")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la boleta")
    public List<DetalleBoletaResponse> detalles(@PathVariable Long id) {
        return boletaService.listarDetalles(id).stream().map(DetalleBoletaResponse::desde).toList();
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cambia el estado de una boleta",
            description = "Solo se permite pasar de EMITIDA a ENTREGADA.")
    @ApiResponse(responseCode = "200", description = "Estado actualizado")
    @ApiResponse(responseCode = "400", description = "Estado faltante o inválido")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la boleta")
    @ApiResponse(responseCode = "409", description = "Cambio de estado no permitido")
    public BoletaResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody BoletaUpdateRequest request) {
        return BoletaResponse.resumen(boletaService.cambiarEstado(id, request.estado()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Anula una boleta y devuelve el stock")
    @ApiResponse(responseCode = "204", description = "Boleta anulada")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la boleta")
    @ApiResponse(responseCode = "409", description = "La boleta ya estaba anulada")
    public void anular(@PathVariable Long id) {
        boletaService.anular(id);
    }
}