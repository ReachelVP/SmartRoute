package cr.ac.una.smartroute.data.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import cr.ac.una.smartroute.AbstractIntegrationTest;
import cr.ac.una.smartroute.data.entity.Lugar;
import cr.ac.una.smartroute.data.specification.LugarSpecifications;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

/** Pruebas de integración contra SQL Server real (Testcontainers). */
@SpringBootTest
class LugarRepositoryIT extends AbstractIntegrationTest {

    @Autowired
    private LugarRepository lugarRepository;

    @Autowired
    private ProvinciaRepository provinciaRepository;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Test
    @Transactional
    void guardarYEncontrarLugar_roundTripBasico() {
        Lugar nuevo = new Lugar();
        nuevo.setNombre("Jardín Botánico Lankester");
        nuevo.setProvincia(provinciaRepository.getReferenceById(1L)); // San José
        nuevo.setCategoria(categoriaRepository.getReferenceById(1L)); // Natural
        nuevo.setCostoEstimado(new BigDecimal("6000.00"));
        nuevo.setNivelAccesibilidad("MEDIA");
        nuevo.setRequiereTransportePropio(true);
        nuevo.setActivo(true);
        nuevo.setCreadoEn(LocalDateTime.now());

        Lugar guardado = lugarRepository.save(nuevo);

        Optional<Lugar> encontrado = lugarRepository.findById(guardado.getId());
        assertTrue(encontrado.isPresent());
        assertEquals("Jardín Botánico Lankester", encontrado.get().getNombre());
        assertEquals("San José", encontrado.get().getProvincia().getNombre());
    }

    /**
     * Consulta de negocio (Specification, 1 de 2): el filtro de presupuesto debe intersecar con el
     * de provincia, no reemplazarlo. En vez de fijar un número de filas esperado (frágil: cada
     * lugar nuevo que se agrega al catálogo de San José en el seed lo rompería, como pasó al
     * agregar V5__lugares_san_jose.sql), el esperado se calcula filtrando en memoria el mismo
     * resultado "solo por provincia" -- así la prueba sigue validando que la Specification combina
     * ambos filtros correctamente, sin importar cuántos lugares tenga el seed.
     */
    @Test
    void conFiltrosOpcionales_combinaProvinciaYPresupuesto() {
        BigDecimal presupuestoMaximo = new BigDecimal("4000.00");
        List<Lugar> soloSanJose =
                lugarRepository.findAll(LugarSpecifications.conFiltrosOpcionales(1L, null, null, null));
        long esperados = soloSanJose.stream()
                .filter(l -> l.getCostoEstimado().compareTo(presupuestoMaximo) <= 0)
                .count();

        List<Lugar> resultado = lugarRepository.findAll(
                LugarSpecifications.conFiltrosOpcionales(1L, null, presupuestoMaximo, null));

        assertEquals(esperados, resultado.size());
        assertTrue(resultado.stream().allMatch(l -> l.getProvincia().getId().equals(1L)));
        assertTrue(
                resultado.stream().allMatch(l -> l.getCostoEstimado().compareTo(presupuestoMaximo) <= 0));
    }
}
