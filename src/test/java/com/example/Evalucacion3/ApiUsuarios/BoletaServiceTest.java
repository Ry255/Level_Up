package com.example.Evalucacion3.ApiUsuarios;

import com.example.Evalucacion3.ApiUsuarios.dto.BoletaCreateRequest;
import com.example.Evalucacion3.ApiUsuarios.exception.ConflictException;
import com.example.Evalucacion3.ApiUsuarios.exception.NotFoundException;
import com.example.Evalucacion3.ApiUsuarios.model.Boleta;
import com.example.Evalucacion3.ApiUsuarios.model.Categoria;
import com.example.Evalucacion3.ApiUsuarios.model.EstadoBoleta;
import com.example.Evalucacion3.ApiUsuarios.model.Producto;
import com.example.Evalucacion3.ApiUsuarios.repository.CategoriaRepository;
import com.example.Evalucacion3.ApiUsuarios.repository.ProductoRepository;
import com.example.Evalucacion3.ApiUsuarios.service.BoletaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * Pruebas de las reglas de compra con la BD H2 en memoria. Cada test hace rollback al terminar.
 * Usa los usuarios que crea DataInitializer: cliente@gmail.com (normal) y duoc@duocuc.cl (20%).
 */
@SpringBootTest
@Transactional
class BoletaServiceTest {

    private static final String CLIENTE = "cliente@gmail.com";
    private static final String DUOC = "duoc@duocuc.cl";

    @Autowired
    private BoletaService boletaService;
    @Autowired
    private ProductoRepository productoRepository;
    @Autowired
    private CategoriaRepository categoriaRepository;

    private Producto mouse;   // $10.000, stock 5
    private Producto teclado; // $20.000, stock 3

    @BeforeEach
    void datos() {
        Categoria cat = new Categoria();
        cat.setNombre("Test-Perifericos");
        cat = categoriaRepository.save(cat);
        mouse = crearProducto("T-MOUSE", 10000, 5, cat);
        teclado = crearProducto("T-TECL", 20000, 3, cat);
    }

    private Producto crearProducto(String codigo, int precio, int stock, Categoria cat) {
        Producto p = new Producto();
        p.setCodigo(codigo);
        p.setNombre("Producto " + codigo);
        p.setPrecio(precio);
        p.setStock(stock);
        p.setCategoria(cat);
        return productoRepository.save(p);
    }

    private BoletaCreateRequest pedido(Producto p, int cantidad) {
        return new BoletaCreateRequest(List.of(new BoletaCreateRequest.Item(p.getId(), cantidad)));
    }

    @Test
    void creaBoletaCalculaSubtotalYDescuentaStock() {
        BoletaCreateRequest req = new BoletaCreateRequest(List.of(
                new BoletaCreateRequest.Item(mouse.getId(), 2),
                new BoletaCreateRequest.Item(teclado.getId(), 1)));

        Boleta b = boletaService.crear(CLIENTE, req);

        assertEquals(40000, b.getSubtotal());      // 2*10000 + 1*20000
        assertEquals(0, b.getDescuento());
        assertEquals(40000, b.getTotal());
        assertEquals(EstadoBoleta.EMITIDA, b.getEstado());
        assertEquals(2, b.getDetalles().size());
        assertEquals(3, productoRepository.findById(mouse.getId()).orElseThrow().getStock());   // 5-2
        assertEquals(2, productoRepository.findById(teclado.getId()).orElseThrow().getStock()); // 3-1
    }

    @Test
    void usuarioDuocRecibe20PorCientoDeDescuento() {
        Boleta b = boletaService.crear(DUOC, pedido(mouse, 2)); // subtotal 20000

        assertEquals(20000, b.getSubtotal());
        assertEquals(4000, b.getDescuento());
        assertEquals(16000, b.getTotal());
    }

    @Test
    void stockInsuficienteDevuelveConflictoYNoCambiaStock() {
        assertThrows(ConflictException.class, () -> boletaService.crear(CLIENTE, pedido(mouse, 6)));
        assertEquals(5, productoRepository.findById(mouse.getId()).orElseThrow().getStock());
    }

    @Test
    void productoInexistenteDevuelveNotFound() {
        BoletaCreateRequest req = new BoletaCreateRequest(List.of(new BoletaCreateRequest.Item(999999L, 1)));
        assertThrows(NotFoundException.class, () -> boletaService.crear(CLIENTE, req));
    }

    @Test
    void productoDadoDeBajaNoSePuedeComprar() {
        mouse.setActivo(false);
        productoRepository.save(mouse);
        assertThrows(NotFoundException.class, () -> boletaService.crear(CLIENTE, pedido(mouse, 1)));
    }

    @Test
    void mismoProductoEnDosLineasSumaCantidadesParaValidarStock() {
        BoletaCreateRequest req = new BoletaCreateRequest(List.of(
                new BoletaCreateRequest.Item(mouse.getId(), 3),
                new BoletaCreateRequest.Item(mouse.getId(), 3))); // 6 > stock 5
        assertThrows(ConflictException.class, () -> boletaService.crear(CLIENTE, req));
    }

    @Test
    void anularDevuelveElStock() {
        Boleta b = boletaService.crear(CLIENTE, pedido(mouse, 2));
        assertEquals(3, productoRepository.findById(mouse.getId()).orElseThrow().getStock());

        Boleta anulada = boletaService.anular(b.getId());

        assertEquals(EstadoBoleta.ANULADA, anulada.getEstado());
        assertEquals(5, productoRepository.findById(mouse.getId()).orElseThrow().getStock());
    }

    @Test
    void anularDosVecesDevuelveConflicto() {
        Boleta b = boletaService.crear(CLIENTE, pedido(mouse, 1));
        boletaService.anular(b.getId());
        assertThrows(ConflictException.class, () -> boletaService.anular(b.getId()));
    }

    @Test
    void cambiarEstadoDeEmitidaAEntregadaFunciona() {
        Boleta b = boletaService.crear(CLIENTE, pedido(mouse, 1));
        assertEquals(EstadoBoleta.ENTREGADA, boletaService.cambiarEstado(b.getId(), EstadoBoleta.ENTREGADA).getEstado());
    }

    @Test
    void cambiarEstadoNoPermitidoDevuelveConflicto() {
        Boleta b = boletaService.crear(CLIENTE, pedido(mouse, 1));
        boletaService.anular(b.getId());
        assertThrows(ConflictException.class, () -> boletaService.cambiarEstado(b.getId(), EstadoBoleta.ENTREGADA));
    }
}