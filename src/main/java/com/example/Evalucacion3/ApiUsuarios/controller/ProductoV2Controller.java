package com.example.Evalucacion3.ApiUsuarios.controller;

import com.example.Evalucacion3.ApiUsuarios.dto.PaginaResponse;
import com.example.Evalucacion3.ApiUsuarios.dto.ProductoDetalleResponse;
import com.example.Evalucacion3.ApiUsuarios.service.ProductoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Productos v2: lista paginada con filtros y categoría anidada. Público (tienda). */
@RestController
@RequestMapping("/v2/productos")
@Tag(name = "Productos v2", description = "Productos con paginación, filtros y categoría anidada")
public class ProductoV2Controller {

    private final ProductoService productoService;

    public ProductoV2Controller(ProductoService productoService) {
        this.productoService = productoService;
    }

    @GetMapping
    @Operation(summary = "Lista productos activos con paginación, orden y filtros opcionales")
    @ApiResponse(responseCode = "200", description = "Página de productos")
    @ApiResponse(responseCode = "400", description = "Parámetro inválido (page, size, sort o rango de precio)")
    public PaginaResponse<ProductoDetalleResponse> listar(
            @Parameter(description = "Número de página, desde 0") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Tamaño de página (1 a 50)") @RequestParam(defaultValue = "10") int size,
            @Parameter(description = "Orden: campo,asc|desc. Campos: id, codigo, nombre, precio, stock")
            @RequestParam(defaultValue = "id,asc") String sort,
            @Parameter(description = "Filtra por categoría") @RequestParam(required = false) Long categoriaId,
            @Parameter(description = "Texto a buscar en nombre o código") @RequestParam(required = false) String q,
            @Parameter(description = "Precio mínimo (CLP)") @RequestParam(required = false) Integer precioMin,
            @Parameter(description = "Precio máximo (CLP)") @RequestParam(required = false) Integer precioMax) {
        return PaginaResponse.desde(
                productoService.buscar(categoriaId, q, precioMin, precioMax, page, size, sort),
                ProductoDetalleResponse::desde);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene un producto activo con su categoría anidada")
    @ApiResponse(responseCode = "200", description = "Producto con categoría")
    @ApiResponse(responseCode = "404", description = "No existe el producto (o está dado de baja)")
    public ProductoDetalleResponse obtener(@PathVariable Long id) {
        return ProductoDetalleResponse.desde(productoService.obtenerActivo(id));
    }
}