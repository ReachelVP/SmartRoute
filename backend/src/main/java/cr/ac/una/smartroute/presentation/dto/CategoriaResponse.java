package cr.ac.una.smartroute.presentation.dto;

import cr.ac.una.smartroute.data.entity.Categoria;

public record CategoriaResponse(Long id, String nombre) {

    public static CategoriaResponse from(Categoria categoria) {
        return new CategoriaResponse(categoria.getId(), categoria.getNombre());
    }
}
