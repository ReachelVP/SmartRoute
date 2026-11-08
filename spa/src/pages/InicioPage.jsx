import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, apiGet, apiPost } from '../api/client'
import { useAuth } from '../auth/AuthContext'

const MAXIMO_CATEGORIAS = 2
const PRESUPUESTO_ECONOMICO = 5000
// Cada lugar se queda entre 2 y 2.5 horas; sin categoría gastronómica todavía, el almuerzo es un
// bloque libre de 1.5 horas que se inserta al mediodía en vez de una parada real.
const DURACION_MIN_LUGAR = 120
const DURACION_MAX_LUGAR = 150
const MAXIMO_PARADAS = 6
const ALMUERZO_MIN = 90
const MEDIODIA_MIN = 12 * 60
const LIMITE_ALMUERZO_MIN = 14 * 60 // si el recorrido ya pasó las 2pm, no fuerza un almuerzo tardío
const INTERVALO_MIN = 30

const ICONOS_PROVINCIA = {
  'San José': '/images/provincias/san-jose.png',
  Alajuela: '/images/provincias/alajuela.png',
  Cartago: '/images/provincias/cartago.png',
  Heredia: '/images/provincias/heredia.png',
  Guanacaste: '/images/provincias/guanacaste.png',
  Puntarenas: '/images/provincias/puntarenas.png',
  Limón: '/images/provincias/limon.png',
}

const ICONOS_CATEGORIA = {
  Natural: '🌿',
  Cultural: '🏛️',
  Histórica: '🏺',
  Social: '🍹',
}

function iconoCategoria(nombre) {
  return ICONOS_CATEGORIA[nombre] ?? '📍'
}

function minutosDesde(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function formatoHora(minutosTotales) {
  const h = String(Math.floor(minutosTotales / 60) % 24).padStart(2, '0')
  const m = String(minutosTotales % 60).padStart(2, '0')
  return `${h}:${m}`
}

/**
 * Cuánto tiempo darle a cada parada para aprovechar toda la ventana disponible, sin salirse del
 * rango de 2 a 2.5 horas pedido: prueba con la mayor cantidad de paradas posible (hasta
 * MAXIMO_PARADAS o la cantidad de candidatos) y se queda con la primera que alcanza al menos
 * DURACION_MIN_LUGAR por parada -- así, con pocos candidatos o mucho tiempo libre, cada visita se
 * estira hasta DURACION_MAX_LUGAR en vez de dejar horas muertas sin usar.
 */
function calcularDuracionPorParada(minutosDisponibles, cantidadCandidatos) {
  const tope = Math.min(cantidadCandidatos, MAXIMO_PARADAS)
  for (let n = tope; n >= 1; n--) {
    const duracion = Math.floor((minutosDisponibles - INTERVALO_MIN * (n - 1)) / n)
    if (duracion >= DURACION_MIN_LUGAR) {
      return Math.min(duracion, DURACION_MAX_LUGAR)
    }
  }
  return DURACION_MIN_LUGAR
}

/**
 * Reparte los lugares elegidos dentro de la ventana [horaInicio, horaFin) y, apenas el recorrido
 * cruza el mediodía, inserta un bloque de almuerzo de ALMUERZO_MIN antes de seguir. Para de
 * agregar lugares en cuanto ya no alcanza el tiempo -- así la ruta nunca queda sobrecargada.
 */
function generarHorario(lugares, horaInicio, horaFin) {
  const inicioMin = minutosDesde(horaInicio)
  const finMin = minutosDesde(horaFin)
  const necesitaAlmuerzo = inicioMin < LIMITE_ALMUERZO_MIN && finMin > MEDIODIA_MIN
  const minutosDisponibles = finMin - inicioMin - (necesitaAlmuerzo ? ALMUERZO_MIN : 0)
  const duracion = calcularDuracionPorParada(minutosDisponibles, lugares.length)

  let cursor = inicioMin
  let almuerzoInsertado = false
  const resultado = []

  for (const lugar of lugares) {
    if (!almuerzoInsertado && necesitaAlmuerzo && cursor + duracion > MEDIODIA_MIN) {
      if (cursor + ALMUERZO_MIN > finMin) break
      resultado.push({
        tipo: 'almuerzo',
        horaInicio: formatoHora(cursor),
        horaFin: formatoHora(cursor + ALMUERZO_MIN),
      })
      cursor += ALMUERZO_MIN
      almuerzoInsertado = true
    }

    const fin = cursor + duracion
    if (fin > finMin) break

    resultado.push({
      tipo: 'parada',
      lugarId: lugar.id,
      nombre: lugar.nombre,
      categoria: lugar.categoria,
      costoEstimado: lugar.costoEstimado,
      horaInicio: formatoHora(cursor),
      horaFin: formatoHora(fin),
    })
    cursor = fin + INTERVALO_MIN
  }

  return resultado
}

/**
 * Página de inicio = asistente de creación de itinerario, en pasos (misma idea que la versión
 * móvil del proyecto: provincia -> configuración del plan -> categorías -> ruta generada de una
 * sola vez, no una lista de recomendaciones para agregar lugar por lugar).
 */
export default function InicioPage() {
  const { estaAutenticado, sesion } = useAuth()
  const navigate = useNavigate()

  const [paso, setPaso] = useState(0)

  const [provincias, setProvincias] = useState([])
  const [provinciaId, setProvinciaId] = useState(null)

  const [tieneTransporte, setTieneTransporte] = useState(null)
  const [presupuesto, setPresupuesto] = useState(null)
  const [horaInicio, setHoraInicio] = useState('09:00')
  const [horaFin, setHoraFin] = useState('18:00')
  const [errorHorario, setErrorHorario] = useState('')

  const [categorias, setCategorias] = useState([])
  const [categoriaIds, setCategoriaIds] = useState([])
  const [generando, setGenerando] = useState(false)

  const [paradas, setParadas] = useState([])
  const [fecha, setFecha] = useState('')
  const [confirmarExceso, setConfirmarExceso] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorFormulario, setErrorFormulario] = useState(null)
  const [itinerarioConfirmado, setItinerarioConfirmado] = useState(null)

  useEffect(() => {
    if (!estaAutenticado) return
    apiGet('/api/provincias').then((lista) => setProvincias(lista))
    apiGet('/api/categorias').then((lista) => setCategorias(lista))
  }, [estaAutenticado])

  function reiniciar() {
    setPaso(0)
    setProvinciaId(null)
    setTieneTransporte(null)
    setPresupuesto(null)
    setHoraInicio('09:00')
    setHoraFin('18:00')
    setCategoriaIds([])
    setParadas([])
    setFecha('')
    setConfirmarExceso(false)
    setItinerarioConfirmado(null)
  }

  function alternarCategoria(id) {
    setCategoriaIds((actuales) => {
      if (actuales.includes(id)) return actuales.filter((c) => c !== id)
      if (actuales.length >= MAXIMO_CATEGORIAS) return actuales
      return [...actuales, id]
    })
  }

  function validarHorarioYContinuar() {
    if (minutosDesde(horaFin) - minutosDesde(horaInicio) < DURACION_MIN_LUGAR) {
      setErrorHorario('La hora fin debe dejar tiempo para al menos un lugar (2 horas) después de la hora inicio.')
      return
    }
    setErrorHorario('')
    setPaso(2)
  }

  async function generarRuta() {
    if (categoriaIds.length === 0 || !provinciaId) return
    setGenerando(true)
    setErrorFormulario(null)
    try {
      const resultadosPorCategoria = await Promise.all(
        categoriaIds.map((categoriaId) =>
          apiGet('/api/v1/lugares', {
            provinciaId,
            categoriaId,
            size: 50,
            presupuestoMaximo: presupuesto === 'ECONOMICO' ? PRESUPUESTO_ECONOMICO : undefined,
            sinTransportePropio: tieneTransporte === false ? true : undefined,
          }),
        ),
      )
      const vistos = new Set()
      const lugares = []
      for (const pagina of resultadosPorCategoria) {
        for (const lugar of pagina.contenido) {
          if (!vistos.has(lugar.id)) {
            vistos.add(lugar.id)
            lugares.push(lugar)
          }
        }
      }
      lugares.sort((a, b) => a.nombre.localeCompare(b.nombre))
      setParadas(generarHorario(lugares, horaInicio, horaFin))
      setPaso(3)
    } catch {
      setErrorFormulario('No se pudo generar la ruta. Intentá de nuevo.')
    } finally {
      setGenerando(false)
    }
  }

  function quitarParada(indice) {
    setParadas((actuales) => actuales.filter((_, i) => i !== indice))
  }

  function cambiarHoraParada(indice, campo, valor) {
    setParadas((actuales) => actuales.map((p, i) => (i === indice ? { ...p, [campo]: valor } : p)))
  }

  async function confirmarItinerario() {
    const paradasReales = paradas.filter((p) => p.tipo === 'parada')
    if (paradasReales.length === 0 || !fecha) return
    setEnviando(true)
    setErrorFormulario(null)
    try {
      const creado = await apiPost('/api/v1/itinerarios', {
        fecha,
        confirmarExcesoPresupuesto: confirmarExceso,
        paradas: paradasReales.map(({ lugarId, horaInicio: inicio, horaFin: fin }, indice) => ({
          lugarId,
          orden: indice + 1,
          horaInicio: inicio,
          horaFin: fin,
        })),
      })
      setItinerarioConfirmado(creado)
    } catch (excepcion) {
      setErrorFormulario(excepcion instanceof ApiError ? excepcion.message : 'Ocurrió un error inesperado.')
    } finally {
      setEnviando(false)
    }
  }

  if (!estaAutenticado) {
    return (
      <main className="page">
        <h1>SmartRoute</h1>
        <p>
          Planificá tus fines de semana: descubrí y organizá actividades recreativas y turismo
          interno en Costa Rica según tus preferencias.
        </p>
        <p className="nota-demo">
          Iniciá sesión para crear un itinerario a tu medida — el catálogo de{' '}
          <strong>Lugares</strong> es público si solo querés explorarlo.
        </p>
        <button className="btn" type="button" onClick={() => navigate('/login')}>
          Ingresar
        </button>
      </main>
    )
  }

  const paradasReales = paradas.filter((p) => p.tipo === 'parada')
  const costoTotal = paradasReales.reduce((suma, p) => suma + Number(p.costoEstimado), 0)

  return (
    <div className="wizard">
      {itinerarioConfirmado ? (
          <>
            <h2 className="wizard-step__titulo">¡Listo, {sesion.nombre}!</h2>
            <p className="wizard-step__subtitulo">
              Tu itinerario del {itinerarioConfirmado.fecha} quedó confirmado con{' '}
              {itinerarioConfirmado.paradas.length} parada(s).
            </p>
            <button className="btn-primario" type="button" onClick={reiniciar}>
              Crear otra ruta
            </button>
            <button className="btn-secundario" type="button" onClick={() => navigate('/itinerarios')}>
              Ver mis itinerarios
            </button>
          </>
        ) : (
          <>
            {paso === 0 && (
              <>
                <h2 className="wizard-step__titulo">¿A dónde quieres ir hoy?</h2>
                <p className="wizard-step__subtitulo">Seleccioná una provincia para comenzar</p>
                <div className="provincia-grid">
                  {provincias.map((provincia) => (
                    <button
                      key={provincia.id}
                      type="button"
                      className={`provincia-card ${provinciaId === provincia.id ? 'provincia-card--seleccionada' : ''}`}
                      onClick={() => setProvinciaId(provincia.id)}
                    >
                      {ICONOS_PROVINCIA[provincia.nombre] && (
                        <img src={ICONOS_PROVINCIA[provincia.nombre]} alt={provincia.nombre} />
                      )}
                    </button>
                  ))}
                </div>
                <button className="btn-primario" type="button" disabled={!provinciaId} onClick={() => setPaso(1)}>
                  Continuar
                </button>
              </>
            )}

            {paso === 1 && (
              <>
                <div className="wizard-step__nav">
                  <button className="wizard-step__volver" type="button" onClick={() => setPaso(0)}>
                    ‹ Atrás
                  </button>
                </div>
                <h2 className="wizard-step__titulo">Configurá tu plan</h2>

                <p className="wizard-field-label">¿Tenés transporte propio?</p>
                <div className="choice-row">
                  <button
                    type="button"
                    className={`choice-btn ${tieneTransporte === true ? 'choice-btn--seleccionado' : ''}`}
                    onClick={() => setTieneTransporte(true)}
                  >
                    Sí
                  </button>
                  <button
                    type="button"
                    className={`choice-btn ${tieneTransporte === false ? 'choice-btn--seleccionado' : ''}`}
                    onClick={() => setTieneTransporte(false)}
                  >
                    No
                  </button>
                </div>

                <p className="wizard-field-label">Presupuesto</p>
                <button
                  type="button"
                  className={`budget-option ${presupuesto === 'SIN_RESTRICCION' ? 'budget-option--seleccionado' : ''}`}
                  onClick={() => setPresupuesto('SIN_RESTRICCION')}
                >
                  Sin restricción
                </button>
                <button
                  type="button"
                  className={`budget-option ${presupuesto === 'ECONOMICO' ? 'budget-option--seleccionado' : ''}`}
                  onClick={() => setPresupuesto('ECONOMICO')}
                >
                  Económico (hasta ₡{PRESUPUESTO_ECONOMICO.toLocaleString('es-CR')})
                </button>

                <p className="wizard-field-label">Horario disponible</p>
                <div className="choice-row">
                  <label className="campo-hora">
                    Desde
                    <input type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
                  </label>
                  <label className="campo-hora">
                    Hasta
                    <input type="time" value={horaFin} onChange={(e) => setHoraFin(e.target.value)} />
                  </label>
                </div>
                {errorHorario && <p className="status status--error">{errorHorario}</p>}

                <button
                  className="btn-primario"
                  type="button"
                  disabled={tieneTransporte === null || presupuesto === null}
                  onClick={validarHorarioYContinuar}
                >
                  Continuar
                </button>
              </>
            )}

            {paso === 2 && (
              <>
                <div className="wizard-step__nav">
                  <button className="wizard-step__volver" type="button" onClick={() => setPaso(1)}>
                    ‹ Atrás
                  </button>
                </div>
                <h2 className="wizard-step__titulo">¿Qué te gustaría hacer?</h2>
                <p className="wizard-step__subtitulo">Podés elegir hasta {MAXIMO_CATEGORIAS} categorías</p>
                <div className="categoria-grid">
                  {categorias.map((categoria) => {
                    const seleccionada = categoriaIds.includes(categoria.id)
                    const deshabilitada = !seleccionada && categoriaIds.length >= MAXIMO_CATEGORIAS
                    return (
                      <button
                        key={categoria.id}
                        type="button"
                        disabled={deshabilitada}
                        className={`categoria-pill ${seleccionada ? 'categoria-pill--seleccionada' : ''}`}
                        onClick={() => alternarCategoria(categoria.id)}
                      >
                        <span>{iconoCategoria(categoria.nombre)}</span> {categoria.nombre}
                      </button>
                    )
                  })}
                </div>

                {errorFormulario && <p className="status status--error">{errorFormulario}</p>}

                <button
                  className="btn-primario"
                  type="button"
                  disabled={categoriaIds.length === 0 || generando}
                  onClick={generarRuta}
                >
                  {generando ? 'Generando...' : '✨ Generar mi ruta'}
                </button>
              </>
            )}

            {paso === 3 && (
              <>
                <div className="wizard-step__nav">
                  <button className="wizard-step__volver" type="button" onClick={() => setPaso(2)}>
                    ‹ Atrás
                  </button>
                </div>
                <h2 className="wizard-step__titulo">Tu ruta</h2>

                {paradasReales.length === 0 ? (
                  <p className="wizard-step__subtitulo">
                    Ningún lugar de esas categorías está disponible con ese presupuesto o transporte en esa
                    provincia, o no alcanza el horario elegido. Probá ajustando la configuración.
                  </p>
                ) : (
                  <>
                    {paradas.map((parada, indice) =>
                      parada.tipo === 'almuerzo' ? (
                        <div className="ruta-stop ruta-stop--almuerzo" key={`almuerzo-${indice}`}>
                          <div className="ruta-stop__icono">🍽️</div>
                          <div className="ruta-stop__info">
                            <div className="ruta-stop__nombre">Almuerzo libre</div>
                            <div className="ruta-stop__detalle">
                              🕑 {parada.horaInicio} a {parada.horaFin}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="ruta-stop" key={`${parada.lugarId}-${indice}`}>
                          <div className="ruta-stop__icono">{iconoCategoria(parada.categoria)}</div>
                          <div className="ruta-stop__info">
                            <div className="ruta-stop__nombre">{parada.nombre}</div>
                            <div className="ruta-stop__detalle">
                              🕑{' '}
                              <input
                                type="time"
                                value={parada.horaInicio}
                                onChange={(e) => cambiarHoraParada(indice, 'horaInicio', e.target.value)}
                              />{' '}
                              a{' '}
                              <input
                                type="time"
                                value={parada.horaFin}
                                onChange={(e) => cambiarHoraParada(indice, 'horaFin', e.target.value)}
                              />
                            </div>
                            <div className="ruta-stop__detalle">💰 ₡{parada.costoEstimado}</div>
                            <button className="ruta-stop__quitar" type="button" onClick={() => quitarParada(indice)}>
                              Quitar
                            </button>
                          </div>
                        </div>
                      ),
                    )}

                    <div className="ruta-resumen">
                      <span>Costo estimado</span>
                      <span>₡{costoTotal.toLocaleString('es-CR')}</span>
                    </div>

                    <p className="wizard-field-label">Fecha</p>
                    <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />

                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.9rem' }}>
                      <input
                        type="checkbox"
                        checked={confirmarExceso}
                        onChange={(e) => setConfirmarExceso(e.target.checked)}
                      />
                      Confirmar aunque supere el presupuesto máximo del perfil
                    </label>

                    {errorFormulario && <p className="status status--error">{errorFormulario}</p>}

                    <button
                      className="btn-primario"
                      type="button"
                      style={{ marginTop: '1rem' }}
                      disabled={enviando || paradasReales.length === 0 || !fecha}
                      onClick={confirmarItinerario}
                    >
                      {enviando ? 'Confirmando...' : 'Confirmar itinerario'}
                    </button>
                  </>
                )}

                <button className="btn-secundario" type="button" onClick={reiniciar}>
                  Generar otra ruta
                </button>
              </>
            )}
          </>
        )}
    </div>
  )
}
