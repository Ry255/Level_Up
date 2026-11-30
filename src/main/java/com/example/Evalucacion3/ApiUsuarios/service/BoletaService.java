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
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Boletas: acceso a datos + reglas de compra (RN01 a RN08).
 * Cada metodo que cambia datos es una sola transaccion: si algo falla, no se guarda nada (RN06).
 */
@Service
public class BoletaService {

    /** Descuento para usuarios Duoc (es_duoc = true): 20% sobre el subtotal. */
    private static final double DESCUENTO_DUOC = 0.20;

    /** Campos por los que se permite ordenar en GET /v2/boletas. */
    private static final Set<String> CAMPOS_ORDEN = Set.of("id", "fecha", "subtotal", "total", "estado");
    private static final int TAMANO_MAXIMO = 50;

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

    /**
     * v2: boletas paginadas, ordenadas y con filtros opcionales (estado, usuario, rango de fechas).
     * sort viene como "campo,asc" o "campo,desc" (por ejemplo "fecha,desc").
     */
    @Transactional(readOnly = true)
    public Page<Boleta> buscar(EstadoBoleta estado, Long usuarioId, LocalDate desde, LocalDate hasta,
                               int page, int size, String sort) {
        if (page < 0) {
            throw new BadRequestException("page no puede ser negativo");
        }
        if (size < 1 || size > TAMANO_MAXIMO) {
            throw new BadRequestException("size debe estar entre 1 y " + TAMANO_MAXIMO);
        }
        if (desde != null && hasta != null && desde.isAfter(hasta)) {
            throw new BadRequestException("'desde' no puede ser posterior a 'hasta'");
        }

        String[] partes = (sort == null || sort.isBlank() ? "fecha,desc" : sort).split(",");
        String campo = partes[0].trim();
        if (!CAMPOS_ORDEN.contains(campo)) {
            throw new BadRequestException("No se puede ordenar por '" + campo + "'. Use: " + CAMPOS_ORDEN);
        }
        boolean ascendente = partes.length > 1 && partes[1].trim().equalsIgnoreCase("asc");
        Sort orden = ascendente ? Sort.by(campo).ascending() : Sort.by(campo).descending();

        Specification<Boleta> filtros = (root, query, cb) -> {
            List<Predicate> condiciones = new ArrayList<>();
            if (estado != null) {
                condiciones.add(cb.equal(root.get("estado"), estado));
            }
            if (usuarioId != null) {
                condiciones.add(cb.equal(root.get("usuario").get("id"), usuarioId));
            }
            if (desde != null) {
                condiciones.add(cb.greaterThanOrEqualTo(root.<LocalDateTime>get("fecha"), desde.atStartOfDay()));
            }
            if (hasta != null) {
                condiciones.add(cb.lessThanOrEqualTo(root.<LocalDateTime>get("fecha"), hasta.atTime(LocalTime.MAX)));
            }
            return cb.and(condiciones.toArray(new Predicate[0]));
        };

        return boletaRepository.findAll(filtros, PageRequest.of(page, size, orden));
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