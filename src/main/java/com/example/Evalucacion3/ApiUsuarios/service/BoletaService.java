package com.example.Evalucacion3.ApiUsuarios.service;

import com.example.Evalucacion3.ApiUsuarios.dto.BoletaCreateRequest;
import com.example.Evalucacion3.ApiUsuarios.exception.BadRequestException;
import com.example.Evalucacion3.ApiUsuarios.exception.ConflictException;
import com.example.Evalucacion3.ApiUsuarios.exception.NotFoundException;
import com.example.Evalucacion3.ApiUsuarios.model.Boleta;
import com.example.Evalucacion3.ApiUsuarios.model.DetalleBoleta;
import com.example.Evalucacion3.ApiUsuarios.model.EstadoBoleta;
import com.example.Evalucacion3.ApiUsuarios.model.Producto;
import com.example.Evalucacion3.ApiUsuarios.model.Usuario;
import com.example.Evalucacion3.ApiUsuarios.repository.BoletaRepository;
import com.example.Evalucacion3.ApiUsuarios.repository.DetalleBoletaRepository;
import com.example.Evalucacion3.ApiUsuarios.repository.ProductoRepository;
import com.example.Evalucacion3.ApiUsuarios.repository.UsuarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Boletas: acceso a datos + reglas de compra (RN01 a RN08).
 * Cada metodo que cambia datos es una sola transaccion: si algo falla, no se guarda nada (RN06).
 */
@Service
public class BoletaService {

    /** Descuento para usuarios Duoc (es_duoc = true): 20% sobre el subtotal. */
    private static final double DESCUENTO_DUOC = 0.20;

    private final BoletaRepository boletaRepository;
    private final DetalleBoletaRepository detalleBoletaRepository;
    private final ProductoRepository productoRepository;
    private final UsuarioRepository usuarioRepository;

    public BoletaService(BoletaRepository boletaRepository,
                         DetalleBoletaRepository detalleBoletaRepository,
                         ProductoRepository productoRepository,
                         UsuarioRepository usuarioRepository) {
        this.boletaRepository = boletaRepository;
        this.detalleBoletaRepository = detalleBoletaRepository;
        this.productoRepository = productoRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional(readOnly = true)
    public List<Boleta> listar() {
        return boletaRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Boleta obtener(Long id) {
        return boletaRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("No existe la boleta con id " + id));
    }

    @Transactional(readOnly = true)
    public List<DetalleBoleta> listarDetalles(Long boletaId) {
        obtener(boletaId);
        return detalleBoletaRepository.findByBoletaId(boletaId);
    }

    @Transactional
    public Boleta guardar(Boleta boleta) {
        return boletaRepository.save(boleta);
    }

    /**
     * Crea una boleta para el usuario logueado.
     * RN01 el precio sale de PRODUCTO, no del request. RN02 minimo 1 item. RN03 producto existente y activo (404).
     * RN04 stock suficiente (409). RN05 subtotal, descuento Duoc y total. RN06 todo en una transaccion.
     */
    @Transactional
    public Boleta crear(String emailUsuario, BoletaCreateRequest request) {
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailUsuario)
                .orElseThrow(() -> new NotFoundException("No existe el usuario " + emailUsuario));

        if (request == null || request.items() == null || request.items().isEmpty()) {
            throw new BadRequestException("La boleta debe tener al menos un producto");
        }

        // Si el mismo producto viene en dos lineas, se suman (asi el stock se valida sobre el total pedido).
        Map<Long, Integer> pedido = new LinkedHashMap<>();
        for (BoletaCreateRequest.Item item : request.items()) {
            if (item.cantidad() < 1) {
                throw new BadRequestException("La cantidad debe ser al menos 1");
            }
            pedido.merge(item.productoId(), item.cantidad(), Integer::sum);
        }

        Boleta boleta = new Boleta();
        boleta.setUsuario(usuario);

        int subtotal = 0;
        for (Map.Entry<Long, Integer> linea : pedido.entrySet()) {
            Producto producto = productoRepository.findByIdAndActivoTrue(linea.getKey())
                    .orElseThrow(() -> new NotFoundException("No existe el producto con id " + linea.getKey()));
            int cantidad = linea.getValue();

            if (producto.getStock() < cantidad) {
                throw new ConflictException("Stock insuficiente para '" + producto.getNombre()
                        + "': hay " + producto.getStock() + " y se pidieron " + cantidad);
            }
            producto.setStock(producto.getStock() - cantidad);
            productoRepository.save(producto);

            DetalleBoleta detalle = new DetalleBoleta();
            detalle.setProducto(producto);
            detalle.setCantidad(cantidad);
            detalle.setPrecioUnitario(producto.getPrecio());
            detalle.setSubtotal(producto.getPrecio() * cantidad);
            boleta.agregarDetalle(detalle);

            subtotal += detalle.getSubtotal();
        }

        int descuento = usuario.isEsDuoc() ? (int) Math.round(subtotal * DESCUENTO_DUOC) : 0;
        boleta.setSubtotal(subtotal);
        boleta.setDescuento(descuento);
        boleta.setTotal(subtotal - descuento);
        boleta.setEstado(EstadoBoleta.EMITIDA);

        return boletaRepository.save(boleta);
    }

    /** RN07 (parte 1): el unico cambio de estado permitido es EMITIDA a ENTREGADA. */
    @Transactional
    public Boleta cambiarEstado(Long id, EstadoBoleta nuevoEstado) {
        Boleta boleta = obtener(id);
        if (boleta.getEstado() != EstadoBoleta.EMITIDA || nuevoEstado != EstadoBoleta.ENTREGADA) {
            throw new ConflictException("Cambio de estado no permitido: " + boleta.getEstado()
                    + " a " + nuevoEstado + " (solo EMITIDA a ENTREGADA)");
        }
        boleta.setEstado(EstadoBoleta.ENTREGADA);
        return boletaRepository.save(boleta);
    }

    /** RN08: anular devuelve el stock de cada linea. Si ya estaba anulada, 409. */
    @Transactional
    public Boleta anular(Long id) {
        Boleta boleta = obtener(id);
        if (boleta.getEstado() == EstadoBoleta.ANULADA) {
            throw new ConflictException("La boleta " + id + " ya esta anulada");
        }
        for (DetalleBoleta detalle : boleta.getDetalles()) {
            Producto producto = detalle.getProducto();
            producto.setStock(producto.getStock() + detalle.getCantidad());
            productoRepository.save(producto);
        }
        boleta.setEstado(EstadoBoleta.ANULADA);
        return boletaRepository.save(boleta);
    }
}