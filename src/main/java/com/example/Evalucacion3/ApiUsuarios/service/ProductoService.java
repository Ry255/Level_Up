package com.example.Evalucacion3.ApiUsuarios.service;

import com.example.Evalucacion3.ApiUsuarios.dto.ProductoRequest;
import com.example.Evalucacion3.ApiUsuarios.exception.BadRequestException;
import com.example.Evalucacion3.ApiUsuarios.exception.ConflictException;
import com.example.Evalucacion3.ApiUsuarios.exception.NotFoundException;
import com.example.Evalucacion3.ApiUsuarios.model.Categoria;
import com.example.Evalucacion3.ApiUsuarios.model.Producto;
import com.example.Evalucacion3.ApiUsuarios.repository.CategoriaRepository;
import com.example.Evalucacion3.ApiUsuarios.repository.ProductoRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** Productos. RN09: código único, precio mayor a 0, stock no negativo, categoría existente. */
@Service
public class ProductoService {

    /** Campos por los que se permite ordenar en GET /v2/productos. */
    private static final Set<String> CAMPOS_ORDEN = Set.of("id", "codigo", "nombre", "precio", "stock");
    private static final int TAMANO_MAXIMO = 50;

    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;

    public ProductoService(ProductoRepository productoRepository, CategoriaRepository categoriaRepository) {
        this.productoRepository = productoRepository;
        this.categoriaRepository = categoriaRepository;
    }

    /** Solo productos activos (los que ve la tienda). */
    @Transactional(readOnly = true)
    public List<Producto> listarActivos() {
        return productoRepository.findByActivoTrue();
    }

    /** Solo productos activos; uno dado de baja se trata como inexistente (404). */
    @Transactional(readOnly = true)
    public Producto obtenerActivo(Long id) {
        return productoRepository.findByIdAndActivoTrue(id)
                .orElseThrow(() -> new NotFoundException("No existe el producto con id " + id));
    }

    @Transactional(readOnly = true)
    public Producto obtener(Long id) {
        return productoRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("No existe el producto con id " + id));
    }

    @Transactional
    public Producto guardar(Producto producto) {
        return productoRepository.save(producto);
    }

    @Transactional
    public Producto crear(ProductoRequest request) {
        validarValores(request);
        String codigo = request.codigo().trim();
        if (productoRepository.existsByCodigoIgnoreCase(codigo)) {
            throw new ConflictException("Ya existe un producto con el código '" + codigo + "'");
        }
        Producto producto = new Producto();
        aplicar(producto, request);
        return productoRepository.save(producto);
    }

    @Transactional
    public Producto actualizar(Long id, ProductoRequest request) {
        Producto producto = obtener(id);
        validarValores(request);
        String codigo = request.codigo().trim();
        if (productoRepository.existsByCodigoIgnoreCaseAndIdNot(codigo, id)) {
            throw new ConflictException("Ya existe otro producto con el código '" + codigo + "'");
        }
        aplicar(producto, request);
        return productoRepository.save(producto);
    }

    /** Baja lógica (RN12): el producto queda activo = false para no romper las boletas históricas. */
    @Transactional
    public void darDeBaja(Long id) {
        Producto producto = obtener(id);
        producto.setActivo(false);
        productoRepository.save(producto);
    }

    /**
     * v2: productos activos paginados, ordenados y con filtros opcionales
     * (categoría, texto en nombre o código, rango de precio). sort = "campo,asc|desc".
     */
    @Transactional(readOnly = true)
    public Page<Producto> buscar(Long categoriaId, String q, Integer precioMin, Integer precioMax,
                                 int page, int size, String sort) {
        if (page < 0) {
            throw new BadRequestException("page no puede ser negativo");
        }
        if (size < 1 || size > TAMANO_MAXIMO) {
            throw new BadRequestException("size debe estar entre 1 y " + TAMANO_MAXIMO);
        }
        if (precioMin != null && precioMax != null && precioMin > precioMax) {
            throw new BadRequestException("precioMin no puede ser mayor que precioMax");
        }

        String[] partes = (sort == null || sort.isBlank() ? "id,asc" : sort).split(",");
        String campo = partes[0].trim();
        if (!CAMPOS_ORDEN.contains(campo)) {
            throw new BadRequestException("No se puede ordenar por '" + campo + "'. Use: " + CAMPOS_ORDEN);
        }
        boolean descendente = partes.length > 1 && partes[1].trim().equalsIgnoreCase("desc");
        Sort orden = descendente ? Sort.by(campo).descending() : Sort.by(campo).ascending();

        Specification<Producto> filtros = (root, query, cb) -> {
            List<Predicate> condiciones = new ArrayList<>();
            condiciones.add(cb.isTrue(root.<Boolean>get("activo")));
            if (categoriaId != null) {
                condiciones.add(cb.equal(root.get("categoria").get("id"), categoriaId));
            }
            if (q != null && !q.isBlank()) {
                String patron = "%" + q.trim().toLowerCase() + "%";
                condiciones.add(cb.or(
                        cb.like(cb.lower(root.<String>get("nombre")), patron),
                        cb.like(cb.lower(root.<String>get("codigo")), patron)));
            }
            if (precioMin != null) {
                condiciones.add(cb.greaterThanOrEqualTo(root.<Integer>get("precio"), precioMin));
            }
            if (precioMax != null) {
                condiciones.add(cb.lessThanOrEqualTo(root.<Integer>get("precio"), precioMax));
            }
            return cb.and(condiciones.toArray(new Predicate[0]));
        };

        return productoRepository.findAll(filtros, PageRequest.of(page, size, orden));
    }

    /** Se valida también aquí (no solo en el DTO) para que la regla valga aunque se llame al servicio directo. */
    private void validarValores(ProductoRequest r) {
        if (r.codigo() == null || r.codigo().isBlank()) {
            throw new BadRequestException("El código es obligatorio");
        }
        if (r.precio() == null || r.precio() <= 0) {
            throw new BadRequestException("El precio debe ser mayor a 0");
        }
        if (r.stock() == null || r.stock() < 0) {
            throw new BadRequestException("El stock no puede ser negativo");
        }
        if (r.categoriaId() == null) {
            throw new BadRequestException("La categoría es obligatoria");
        }
    }

    private void aplicar(Producto producto, ProductoRequest r) {
        Categoria categoria = categoriaRepository.findById(r.categoriaId())
                .orElseThrow(() -> new NotFoundException("No existe la categoría con id " + r.categoriaId()));
        producto.setCodigo(r.codigo().trim());
        producto.setNombre(r.nombre().trim());
        producto.setDescripcion(r.descripcion());
        producto.setPrecio(r.precio());
        producto.setStock(r.stock());
        producto.setImagen(r.imagen());
        producto.setCategoria(categoria);
    }
}