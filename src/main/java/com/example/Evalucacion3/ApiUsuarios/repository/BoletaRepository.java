package com.example.Evalucacion3.ApiUsuarios.repository;

import com.example.Evalucacion3.ApiUsuarios.model.Boleta;
import com.example.Evalucacion3.ApiUsuarios.model.EstadoBoleta;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.List;

/** JpaSpecificationExecutor permite armar los filtros opcionales de GET /v2/boletas. */
public interface BoletaRepository extends JpaRepository<Boleta, Long>, JpaSpecificationExecutor<Boleta> {

    List<Boleta> findByUsuarioId(Long usuarioId);

    List<Boleta> findByEstado(EstadoBoleta estado);
}