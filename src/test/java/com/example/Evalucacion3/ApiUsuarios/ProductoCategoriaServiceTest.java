package com.example.Evalucacion3.ApiUsuarios;

import com.example.Evalucacion3.ApiUsuarios.dto.CategoriaRequest;
import com.example.Evalucacion3.ApiUsuarios.dto.ProductoRequest;
import com.example.Evalucacion3.ApiUsuarios.exception.BadRequestException;
import com.example.Evalucacion3.ApiUsuarios.exception.ConflictException;
import com.example.Evalucacion3.ApiUsuarios.exception.NotFoundException;
import com.example.Evalucacion3.ApiUsuarios.model.Categoria;
import com.example.Evalucacion3.ApiUsuarios.model.Producto;
import com.example.Evalucacion3.ApiUsuarios.service.CategoriaService;
import com.example.Evalucacion3.ApiUsuarios.service.ProductoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Reglas de productos y categorías (RN09, RN10, RN12) con H2 en memoria; cada test hace rollback. */
@SpringBootTest
@Transactional
class ProductoCategoriaServiceTest {

    @Autowired
    private ProductoService productoService;
    @Autowired
    private CategoriaService categoriaService;

    private Categoria perifericos;
    private Categoria consolas;

    @BeforeEach
    void datos() {
        perifericos = categoriaService.crear(new CategoriaRequest("PT-Perifericos", "Mouse y teclados"));
        consolas = categoriaService.crear(new CategoriaRequest("PT-Consolas", null));
    }

    private ProductoRequest pedido(String codigo, String nombre, int precio, int stock, Categoria cat) {
        return new ProductoRequest(codigo, nombre, null, precio, stock, null, cat.getId());
    }

    // ---------- Categorías ----------

    @Test
    void categoriaConNombreRepetidoDevuelveConflicto() {
        assertThrows(ConflictException.class,
                () -> categoriaService.crear(new CategoriaRequest("pt-perifericos", null))); // sin distinguir mayúsculas
    }

    @Test
    void actualizarCategoriaConNombreDeOtraDevuelveConflicto() {
        assertThrows(ConflictException.class,
                () -> categoriaService.actualizar(consolas.getId(), new CategoriaRequest("PT-Perifericos", null)));
    }

    @Test
    void actualizarCategoriaConSuPropioNombreFunciona() {
        Categoria c = categoriaService.actualizar(consolas.getId(), new CategoriaRequest("PT-Consolas", "Nueva desc"));
        assertEquals("Nueva desc", c.getDescripcion());
    }

    @Test
    void noSePuedeEliminarCategoriaConProductos() {
        productoService.crear(pedido("PT-001", "Mouse", 10000, 5, perifericos));
        assertThrows(ConflictException.class, () -> categoriaService.eliminar(perifericos.getId()));
    }

    @Test
    void categoriaSinProductosSeElimina() {
        categoriaService.eliminar(consolas.getId());
        assertThrows(NotFoundException.class, () -> categoriaService.obtener(consolas.getId()));
    }

    // ---------- Productos ----------

    @Test
    void creaProductoValido() {
        Producto p = productoService.crear(pedido("PT-001", "Mouse Gamer", 15000, 8, perifericos));

        assertEquals("PT-001", p.getCodigo());
        assertEquals(15000, p.getPrecio());
        assertEquals(8, p.getStock());
        assertTrue(p.isActivo());
        assertEquals(perifericos.getId(), p.getCategoria().getId());
    }

    @Test
    void codigoRepetidoDevuelveConflicto() {
        productoService.crear(pedido("PT-001", "Mouse", 10000, 5, perifericos));
        assertThrows(ConflictException.class,
                () -> productoService.crear(pedido("pt-001", "Otro", 20000, 1, perifericos)));
    }

    @Test
    void precioCeroONegativoDevuelveBadRequest() {
        assertThrows(BadRequestException.class, () -> productoService.crear(pedido("PT-002", "X", 0, 1, perifericos)));
        assertThrows(BadRequestException.class, () -> productoService.crear(pedido("PT-003", "X", -5, 1, perifericos)));
    }

    @Test
    void stockNegativoDevuelveBadRequest() {
        assertThrows(BadRequestException.class, () -> productoService.crear(pedido("PT-004", "X", 1000, -1, perifericos)));
    }

    @Test
    void categoriaInexistenteDevuelveNotFound() {
        ProductoRequest req = new ProductoRequest("PT-005", "X", null, 1000, 1, null, 999999L);
        assertThrows(NotFoundException.class, () -> productoService.crear(req));
    }

    @Test
    void actualizarConElCodigoDeOtroProductoDevuelveConflicto() {
        productoService.crear(pedido("PT-001", "Mouse", 10000, 5, perifericos));
        Producto otro = productoService.crear(pedido("PT-002", "Teclado", 20000, 3, perifericos));
        assertThrows(ConflictException.class,
                () -> productoService.actualizar(otro.getId(), pedido("PT-001", "Teclado", 20000, 3, perifericos)));
    }

    @Test
    void actualizarConSuPropioCodigoFunciona() {
        Producto p = productoService.crear(pedido("PT-001", "Mouse", 10000, 5, perifericos));
        Producto actualizado = productoService.actualizar(p.getId(), pedido("PT-001", "Mouse Pro", 12000, 9, consolas));

        assertEquals("Mouse Pro", actualizado.getNombre());
        assertEquals(12000, actualizado.getPrecio());
        assertEquals(consolas.getId(), actualizado.getCategoria().getId());
    }

    @Test
    void darDeBajaOcultaElProducto() {
        Producto p = productoService.crear(pedido("PT-001", "Mouse", 10000, 5, perifericos));

        productoService.darDeBaja(p.getId());

        assertFalse(productoService.obtener(p.getId()).isActivo());           // sigue en la BD
        assertThrows(NotFoundException.class, () -> productoService.obtenerActivo(p.getId()));
        assertTrue(productoService.listarActivos().stream().noneMatch(x -> x.getId().equals(p.getId())));
    }

    // ---------- v2: paginación y filtros ----------

    @Test
    void buscarFiltraPorCategoriaYPagina() {
        productoService.crear(pedido("PT-001", "Mouse", 10000, 5, perifericos));
        productoService.crear(pedido("PT-002", "Teclado", 20000, 5, perifericos));
        productoService.crear(pedido("PT-003", "Consola X", 300000, 5, consolas));

        Page<Producto> pagina = productoService.buscar(perifericos.getId(), null, null, null, 0, 1, "id,asc");

        assertEquals(1, pagina.getContent().size());
        assertEquals(2, pagina.getTotalElements());
        assertEquals("PT-001", pagina.getContent().get(0).getCodigo());
    }

    @Test
    void buscarPorTextoYRangoDePrecio() {
        productoService.crear(pedido("PT-001", "Mouse Gamer", 10000, 5, perifericos));
        productoService.crear(pedido("PT-002", "Teclado Gamer", 20000, 5, perifericos));
        productoService.crear(pedido("PT-003", "Monitor", 90000, 5, perifericos));

        Page<Producto> porTexto = productoService.buscar(perifericos.getId(), "GAMER", null, null, 0, 10, "precio,desc");
        assertEquals(2, porTexto.getTotalElements());
        assertEquals("PT-002", porTexto.getContent().get(0).getCodigo()); // el más caro primero

        Page<Producto> porPrecio = productoService.buscar(perifericos.getId(), null, 15000, 100000, 0, 10, "precio,asc");
        assertEquals(2, porPrecio.getTotalElements());
    }

    @Test
    void buscarNoIncluyeProductosDadosDeBaja() {
        Producto p = productoService.crear(pedido("PT-001", "Mouse", 10000, 5, perifericos));
        productoService.darDeBaja(p.getId());

        Page<Producto> pagina = productoService.buscar(perifericos.getId(), null, null, null, 0, 10, "id,asc");

        assertEquals(0, pagina.getTotalElements());
    }

    @Test
    void buscarConParametrosInvalidosDevuelveBadRequest() {
        assertThrows(BadRequestException.class, () -> productoService.buscar(null, null, null, null, 0, 51, "id,asc"));
        assertThrows(BadRequestException.class, () -> productoService.buscar(null, null, null, null, -1, 10, "id,asc"));
        assertThrows(BadRequestException.class, () -> productoService.buscar(null, null, null, null, 0, 10, "activo,asc"));
        assertThrows(BadRequestException.class, () -> productoService.buscar(null, null, 500, 100, 0, 10, "id,asc"));
    }
}