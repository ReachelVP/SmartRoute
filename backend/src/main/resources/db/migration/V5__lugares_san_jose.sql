-- Más lugares de San José (centro, Montes de Oca, Santa Ana) para que el asistente de creación de
-- itinerario (categoría + provincia -> recomendación) tenga variedad real para mostrar. Se omiten
-- a propósito los que ya existían con otro nombre en V2 (Teatro Nacional, Museo Nacional de Costa
-- Rica, Mercado Central de San José) para no duplicar el mismo sitio con dos filas.
INSERT INTO lugar (nombre, descripcion, provincia_id, categoria_id, costo_estimado, nivel_accesibilidad, requiere_transporte_propio)
VALUES
    ('Plaza de la Cultura', 'Centro cívico sobre los Museos del Banco Central; principal punto de encuentro de la capital.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Histórica'), 0.00, 'ALTA', 0),

    ('Museo Filatélico (Correos y Telégrafos)', 'Edificio neorrenacentista de inicios del siglo XX que alberga el Museo Filatélico.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Histórica'), 1000.00, 'ALTA', 0),

    ('Teatro Popular Melico Salazar', 'Segundo teatro más importante de la capital, frente al Parque Central.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Cultural'), 2000.00, 'ALTA', 0),

    ('Museo del Jade y de la Cultura Precolombina', 'Cinco pisos de exhibiciones; la colección de jade precolombino más grande de América.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Histórica'), 6000.00, 'ALTA', 0),

    ('Museo del Oro Precolombino', 'Bajo la Plaza de la Cultura; miles de piezas de oro de los pueblos originarios y numismática.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Histórica'), 6000.00, 'ALTA', 0),

    ('Museo de Ciencias Naturales La Salle', 'En Sabana Sur; fósiles, animales taxidermizados, minerales y mariposas.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 2000.00, 'MEDIA', 1),

    ('Museo de Arte y Diseño Contemporáneo (MADC)', 'Arte y diseño contemporáneo costarricense y centroamericano.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Cultural'), 1000.00, 'ALTA', 0),

    ('Parque Metropolitano La Sabana', 'El pulmón verde más grande de San José; senderos, deporte y el Estadio Nacional.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 0.00, 'ALTA', 0),

    ('Parque Nacional (San José)', 'Parque céntrico y pintoresco rodeado de monumentos históricos.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 0.00, 'ALTA', 0),

    ('Feria Verde de Aranjuez', 'Feria de sábado por la mañana; comida saludable, música en vivo y ambiente familiar.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Social'), 3000.00, 'ALTA', 0),

    ('Parque del Este', 'Parque recreativo en Montes de Oca, popular entre estudiantes universitarios.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 1000.00, 'MEDIA', 1),

    ('Jardín de Mariposas Spirogyra', 'Mariposario y jardín de vida silvestre cerca del centro de San José.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 10000.00, 'MEDIA', 1),

    ('Butterfly Kingdom Costa Rica', 'Mariposario con especies nativas en exhibición.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 9000.00, 'MEDIA', 1),

    ('Laboratorio y Jardín Mariposario', 'Espacio educativo sobre el ciclo de vida de las mariposas.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 8000.00, 'MEDIA', 1),

    ('Refugio Animal de Costa Rica (Santa Ana)', 'Recorrido corto, totalmente accesible en silla de ruedas, con guía incluido.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Natural'), 5000.00, 'ALTA', 0),

    ('Parque Okayama', 'Jardín japonés abierto al público, contiguo al Parque de La Sabana.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Cultural'), 2000.00, 'ALTA', 0),

    ('Barrio Chino de San José', 'Arco de entrada y cuadras comerciales de influencia china en el centro de la capital.',
     (SELECT id FROM provincia WHERE nombre = 'San José'), (SELECT id FROM categoria WHERE nombre = 'Cultural'), 0.00, 'ALTA', 0);
