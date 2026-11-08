package cr.ac.una.smartroute.presentation;

import cr.ac.una.smartroute.business.CategoriaAdminService;
import cr.ac.una.smartroute.presentation.dto.CategoriaResponse;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Catálogo de categorías de lugar, lectura pública (análogo a {@link ProvinciaController}). */
@RestController
@RequestMapping("/api/categorias")
public class CategoriaController {

    private final CategoriaAdminService categoriaAdminService;

    public CategoriaController(CategoriaAdminService categoriaAdminService) {
        this.categoriaAdminService = categoriaAdminService;
    }

    @GetMapping
    public List<CategoriaResponse> listar() {
        return categoriaAdminService.listarTodas().stream().map(CategoriaResponse::from).toList();
    }
}
