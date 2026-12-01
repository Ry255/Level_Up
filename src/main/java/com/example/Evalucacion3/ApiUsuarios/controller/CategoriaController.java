package com.example.Evalucacion3.ApiUsuarios.controller;

import com.example.Evalucacion3.ApiUsuarios.dto.CategoriaRequest;
import com.example.Evalucacion3.ApiUsuarios.dto.CategoriaResponse;
import com.example.Evalucacion3.ApiUsuarios.service.CategoriaService;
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

/** Categorías v1. GET es público (tienda); POST, PUT y DELETE solo Administrador (SecurityConfig). */
@RestController
@RequestMapping("/v1/categorias")
@Tag(name = "Categorías", description = "Categorías de productos")
public class CategoriaController {

    private final CategoriaService categoriaService;

    public CategoriaController(CategoriaService categoriaService) {
        this.categoriaService = categoriaService;
    }

    @GetMapping
    @Operation(summary = "Lista las categorías")
    @ApiResponse(responseCode = "200", description = "Lista de categorías")
    public List<CategoriaResponse> listar() {
        return categoriaService.listar().stream().map(CategoriaResponse::desde).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtiene una categoría")
    @ApiResponse(responseCode = "200", description = "Categoría encontrada")
    @ApiResponse(responseCode = "404", description = "No existe la categoría")
    public CategoriaResponse obtener(@PathVariable Long id) {
        return CategoriaResponse.desde(categoriaService.obtener(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Crea una categoría")
    @ApiResponse(responseCode = "201", description = "Categoría creada")
    @ApiResponse(responseCode = "400", description = "Datos inválidos")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "409", description = "Ya existe una categoría con ese nombre")
    public CategoriaResponse crear(@Valid @RequestBody CategoriaRequest request) {
        return CategoriaResponse.desde(categoriaService.crear(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifica una categoría")
    @ApiResponse(responseCode = "200", description = "Categoría modificada")
    @ApiResponse(responseCode = "400", description = "Datos inválidos")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la categoría")
    @ApiResponse(responseCode = "409", description = "Ya existe otra categoría con ese nombre")
    public CategoriaResponse actualizar(@PathVariable Long id, @Valid @RequestBody CategoriaRequest request) {
        return CategoriaResponse.desde(categoriaService.actualizar(id, request));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Elimina una categoría sin productos")
    @ApiResponse(responseCode = "204", description = "Categoría eliminada")
    @ApiResponse(responseCode = "401", description = "Sin token o token vencido")
    @ApiResponse(responseCode = "403", description = "El rol no tiene permiso")
    @ApiResponse(responseCode = "404", description = "No existe la categoría")
    @ApiResponse(responseCode = "409", description = "La categoría tiene productos asociados")
    public void eliminar(@PathVariable Long id) {
        categoriaService.eliminar(id);
    }
}