import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, apiGet } from '../api/client'

/**
 * Listado paginado de "mis itinerarios" (con sus tres estados — carga, datos, error —
 * explícitos). La creación de un itinerario nuevo vive en la página de inicio.
 */
export default function ItinerariosPage() {
  const [pagina, setPagina] = useState(null)
  const [numeroPagina, setNumeroPagina] = useState(0)
  const [estadoLista, setEstadoLista] = useState('cargando') // cargando | datos | error
  const [errorLista, setErrorLista] = useState('')

  useEffect(() => {
    setEstadoLista('cargando')
    apiGet('/api/v1/itinerarios', { page: numeroPagina, size: 10 })
      .then((respuesta) => {
        setPagina(respuesta)
        setEstadoLista('datos')
      })
      .catch((excepcion) => {
        setErrorLista(excepcion instanceof ApiError ? excepcion.message : 'No se pudieron cargar los itinerarios.')
        setEstadoLista('error')
      })
  }, [numeroPagina])

  return (
    <section className="container">
      <h1>Mis itinerarios</h1>

      {estadoLista === 'cargando' && <p>Cargando itinerarios...</p>}
      {estadoLista === 'error' && <p className="status status--error">{errorLista}</p>}
      {estadoLista === 'datos' && pagina.contenido.length === 0 && (
        <p>
          Todavía no confirmaste ningún itinerario. Creá uno desde el <Link to="/">inicio</Link>.
        </p>
      )}

      {estadoLista === 'datos' && pagina.contenido.length > 0 && (
        <>
          <table className="tabla">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Presupuesto total</th>
                <th>Paradas</th>
              </tr>
            </thead>
            <tbody>
              {pagina.contenido.map((itinerario) => (
                <tr key={itinerario.id}>
                  <td>{itinerario.fecha}</td>
                  <td>{itinerario.estado}</td>
                  <td>₡{itinerario.presupuestoTotalEstimado}</td>
                  <td>{itinerario.paradas.map((p) => p.nombreLugar).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="paginacion">
            <button type="button" className="btn" disabled={pagina.pagina === 0} onClick={() => setNumeroPagina((p) => p - 1)}>
              « Anterior
            </button>
            <span>
              Página {pagina.pagina + 1} de {pagina.totalPaginas}
            </span>
            <button
              type="button"
              className="btn"
              disabled={pagina.pagina + 1 >= pagina.totalPaginas}
              onClick={() => setNumeroPagina((p) => p + 1)}
            >
              Siguiente »
            </button>
          </div>
        </>
      )}
    </section>
  )
}
