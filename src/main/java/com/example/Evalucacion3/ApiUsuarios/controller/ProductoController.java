package com.example.Evalucacion3.ApiUsuarios.controller;

import com.example.Evalucacion3.ApiUsuarios.dto.ProductoRequest;
import com.example.Evalucacion3.ApiUsuarios.dto.ProductoResponse;
import com.example.Evalucacion3.ApiUsuarios.service.ProductoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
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

/** Productos v1. GET es público (tienda); POST, PUT y DELETE solo Administrador (SecurityConfig). */
@RestController
@RequestMapping("/v1/productos")
@Tag(name = "Productos", description = "Catálogo de productos")
public class ProductoController {

    private final ProductoService productoService;

    public ProductoController(ProductoService productoService) {
        this.productoService = productoService;
    }

    @GetMapping
    @Operation(summary = "Lista los productos activos")
    @ApiResponse(responseCode = "200", description = "Lista de productos activos")
    public List<ProductoResponse> listar() {
        return productoService.listarActivos().stream().map(ProductoResponse::desde).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un producto activo")
    @ApiResponse(responseCode = "200", description = "Producto encontrado")
    @ApiResponse(responseCode = "404", description = "No existe el producto (o está dado de baja)")
    public ProductoResponse obtener(@PathVariable Long id) {
        return ProductoResponse.desde(productoService.obtenerActivo(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crea un producto")
    @ApiResponse(responseCode = "201", description = "Producto creado")
    @ApiResponse(responseCode = "400", description = "Datos inválidos (precio, stock, campos obligatorios)")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la categoría indicada")
    @ApiResponse(responseCode = "409", description = "El código ya está en uso")
    public ProductoResponse crear(@Valid @RequestBody ProductoRequest request) {
        return ProductoResponse.desde(productoService.crear(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifica un producto")
    @ApiResponse(responseCode = "200", description = "Producto modificado")
    @ApiResponse(responseCode = "400", description = "Datos inválidos")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe el producto o la categoría")
    @ApiResponse(responseCode = "409", description = "El código ya está en uso por otro producto")
    public ProductoResponse actualizar(@PathVariable Long id, @Valid @RequestBody ProductoRequest request) {
        return ProductoResponse.desde(productoService.actualizar(id, request));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Da de baja un producto (baja lógica)",
            description = "No se borra de la base: queda activo = false para no romper boletas anteriores.")
    @ApiResponse(responseCode = "204", description = "Producto dado de baja")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe el producto")
    public void darDeBaja(@PathVariable Long id) {
        productoService.darDeBaja(id);
    }
}