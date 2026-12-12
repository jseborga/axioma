-- Axioma · esquema D1
CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,          -- "sub" de Google
  email      TEXT NOT NULL,
  name       TEXT,
  picture    TEXT,
  created_at INTEGER NOT NULL,
  last_seen  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS scores (
  user_id    TEXT NOT NULL REFERENCES users(id),
  day        INTEGER NOT NULL,          -- número del reto diario
  moves      INTEGER NOT NULL,
  hints      INTEGER NOT NULL DEFAULT 0,
  seconds    INTEGER NOT NULL DEFAULT 0,   -- tiempo empleado
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS scores_day ON scores(day, moves, hints, created_at);

-- Sudoku: mejor tiempo de cada jugador en el tablero del día de cada nivel
CREATE TABLE IF NOT EXISTS sudoku (
  user_id    TEXT NOT NULL REFERENCES users(id),
  day        INTEGER NOT NULL,
  level      INTEGER NOT NULL,          -- 1 fácil … 4 experto
  seconds    INTEGER NOT NULL,
  errors     INTEGER NOT NULL DEFAULT 0,
  hints      INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day, level)
);
CREATE INDEX IF NOT EXISTS sudoku_day ON sudoku(day, level, seconds, created_at);

-- ============================================================
-- Retos: concursos entre amigos con código, un tablero por día
-- y clasificación individual o por equipos. Los tableros los
-- genera el organizador al crear el reto y se guardan aquí, así
-- todos juegan exactamente el mismo y el servidor puede comprobar
-- cada resultado sin volver a generarlos.
-- ============================================================
CREATE TABLE IF NOT EXISTS events (
  code       TEXT PRIMARY KEY,          -- código corto para unirse (6 letras)
  name       TEXT NOT NULL,
  owner_id   TEXT NOT NULL REFERENCES users(id),
  game       TEXT NOT NULL DEFAULT 'sudoku', -- sudoku | trivia | memoria | calculo | reflejos | numeros
  level      INTEGER NOT NULL DEFAULT 0, -- nivel del sudoku, 1…5 (0 en los demás juegos)
  mode       TEXT NOT NULL DEFAULT 'solo',  -- 'solo' | 'equipo' | 'pareja'
  team_size  INTEGER NOT NULL DEFAULT 1,
  pace       TEXT NOT NULL DEFAULT 'diario', -- 'diario': una ronda por día · 'seguido': las rondas una tras otra
  start_day  INTEGER NOT NULL,          -- número de día en que empieza
  rounds     INTEGER NOT NULL,          -- rondas (tableros o partidas)
  days       INTEGER NOT NULL DEFAULT 1, -- días que dura (en ritmo diario, = rounds)
  prize      TEXT,                      -- premio para quien gane
  forfeit    TEXT,                      -- penitencia para quien quede último
  seed       INTEGER NOT NULL DEFAULT 0, -- semilla secreta de los juegos rápidos
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS event_rounds (
  event_code TEXT NOT NULL REFERENCES events(code),
  round      INTEGER NOT NULL,          -- 1…rounds
  puzzle     TEXT NOT NULL,             -- 81 cifras, 0 = vacía
  solution   TEXT NOT NULL,             -- 81 cifras
  PRIMARY KEY (event_code, round)
);
CREATE TABLE IF NOT EXISTS event_members (
  event_code TEXT NOT NULL REFERENCES events(code),
  user_id    TEXT NOT NULL REFERENCES users(id),
  team       TEXT,                      -- nombre del equipo (modo equipo o pareja)
  joined_at  INTEGER NOT NULL,
  PRIMARY KEY (event_code, user_id)
);
-- cuándo abrió cada jugador cada ronda (milisegundos): el tiempo de la
-- ronda lo mide el servidor desde ese momento
CREATE TABLE IF NOT EXISTS event_starts (
  event_code TEXT NOT NULL,
  round      INTEGER NOT NULL,
  user_id    TEXT NOT NULL,
  started_at INTEGER NOT NULL,
  PRIMARY KEY (event_code, round, user_id)
);
CREATE TABLE IF NOT EXISTS event_results (
  event_code TEXT NOT NULL,
  round      INTEGER NOT NULL,
  user_id    TEXT NOT NULL,
  team       TEXT,
  seconds    INTEGER NOT NULL,          -- con penalizaciones incluidas
  score      INTEGER NOT NULL DEFAULT 0, -- puntos o milisegundos en los juegos rápidos
  errors     INTEGER NOT NULL DEFAULT 0,
  hints      INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (event_code, round, user_id)
);
CREATE INDEX IF NOT EXISTS event_results_code ON event_results(event_code, round, seconds);

-- ============================================================
-- Sudoku en pareja: una sala, un tablero, y las jugadas de los dos
-- pasan por el servidor, que es quien las comprueba y cronometra.
-- ============================================================
CREATE TABLE IF NOT EXISTS coop (
  code        TEXT PRIMARY KEY,
  level       INTEGER NOT NULL,
  puzzle      TEXT NOT NULL,
  solution    TEXT NOT NULL,
  owner_id    TEXT NOT NULL REFERENCES users(id),
  event_code  TEXT,                     -- si la sala es una ronda de un reto
  round       INTEGER,
  started_at  INTEGER,                  -- primera jugada
  finished_at INTEGER,                  -- última casilla
  errors      INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS coop_members (
  code      TEXT NOT NULL REFERENCES coop(code),
  user_id   TEXT NOT NULL REFERENCES users(id),
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (code, user_id)
);
CREATE TABLE IF NOT EXISTS coop_moves (
  code       TEXT NOT NULL,
  seq        INTEGER NOT NULL,
  user_id    TEXT NOT NULL,
  k          INTEGER NOT NULL,          -- casilla 0…80
  v          INTEGER NOT NULL,          -- cifra
  created_at INTEGER NOT NULL,
  PRIMARY KEY (code, seq)
);

-- ============================================================
-- Concursos de trivia: convocatorias con premio, fechas, dificultad
-- y errores admitidos. Una sola participación por persona; las
-- preguntas se generan en el servidor a partir de la semilla del
-- concurso y del jugador, así que no hace falta guardarlas.
-- ============================================================
CREATE TABLE IF NOT EXISTS contests (
  code          TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  owner_id      TEXT NOT NULL REFERENCES users(id),
  prize         TEXT,
  description   TEXT,
  level         INTEGER NOT NULL,        -- 1 fácil · 2 medio · 3 difícil · 4 progresiva
  max_errors    INTEGER NOT NULL,        -- errores admitidos; uno más y termina la partida
  max_questions INTEGER NOT NULL,        -- 10, 20, 30, 50 o 100
  seconds_per_q INTEGER NOT NULL,        -- tiempo por pregunta
  math          INTEGER NOT NULL DEFAULT 1, -- una de cada cuatro, de cálculo
  public        INTEGER NOT NULL DEFAULT 0, -- aparece en la lista de concursos
  starts_at     INTEGER NOT NULL,        -- milisegundos
  ends_at       INTEGER NOT NULL,        -- milisegundos; entonces se publica el ranking
  seed          INTEGER NOT NULL,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS contests_public ON contests(public, ends_at);
CREATE TABLE IF NOT EXISTS contest_entries (
  code        TEXT NOT NULL REFERENCES contests(code),
  user_id     TEXT NOT NULL REFERENCES users(id),
  joined_at   INTEGER NOT NULL,
  started_at  INTEGER,                   -- primera pregunta: desde aquí ya cuenta la participación
  finished_at INTEGER,
  end_reason  TEXT,                      -- errores | completo | tiempo
  idx         INTEGER NOT NULL DEFAULT 0, -- preguntas respondidas
  correct     INTEGER NOT NULL DEFAULT 0,
  errors      INTEGER NOT NULL DEFAULT 0,
  total_ms    INTEGER NOT NULL DEFAULT 0, -- suma de tiempos de respuesta (desempate)
  q_sent_at   INTEGER,                   -- cuándo se envió la pregunta pendiente
  PRIMARY KEY (code, user_id)
);
CREATE INDEX IF NOT EXISTS contest_entries_rank ON contest_entries(code, correct, errors, total_ms);
CREATE TABLE IF NOT EXISTS contest_answers (
  code    TEXT NOT NULL,
  user_id TEXT NOT NULL,
  idx     INTEGER NOT NULL,
  chosen  INTEGER NOT NULL,              -- opción elegida; -1 si se agotó el tiempo
  ok      INTEGER NOT NULL,
  ms      INTEGER NOT NULL,
  PRIMARY KEY (code, user_id, idx)
);

-- ============================================================
-- The Final Test · instituciones, cursos y bancos de preguntas
-- ============================================================
-- Perfil: aceptación de términos y fecha de nacimiento, obligatorios
-- antes de unirse a una institución, un curso o un concurso.
CREATE TABLE IF NOT EXISTS profiles (
  user_id        TEXT PRIMARY KEY REFERENCES users(id),
  birthdate      TEXT,                   -- AAAA-MM-DD
  terms_version  TEXT,                   -- versión de términos y privacidad aceptada
  terms_at       INTEGER,
  guardian_name  TEXT,                   -- menores de 18: madre, padre o tutor
  guardian_email TEXT,
  guardian_ok    INTEGER NOT NULL DEFAULT 0, -- consentimiento del tutor confirmado
  updated_at     INTEGER NOT NULL
);
-- Institución (universidad, instituto, colegio, empresa o comunidad)
CREATE TABLE IF NOT EXISTS orgs (
  id           TEXT PRIMARY KEY,         -- código corto
  name         TEXT NOT NULL,
  kind         TEXT NOT NULL,
  email_domain TEXT,                     -- si se indica, solo entran cuentas de ese dominio
  levels       TEXT NOT NULL,            -- estructura configurable, JSON: ["Facultad","Carrera","Materia"]
  status       TEXT NOT NULL,            -- pendiente | activa | suspendida
  teacher_code TEXT NOT NULL,            -- enlace para que se unan docentes
  created_by   TEXT NOT NULL REFERENCES users(id),
  created_at   INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS org_members (
  org_id       TEXT NOT NULL REFERENCES orgs(id),
  user_id      TEXT NOT NULL REFERENCES users(id),
  role         TEXT NOT NULL,            -- admin | docente | auxiliar | estudiante | auspiciador
  student_code TEXT,                     -- registro universitario o código interno
  consent_ok   INTEGER NOT NULL DEFAULT 0, -- la institución tiene el consentimiento del tutor
  joined_at    INTEGER NOT NULL,
  PRIMARY KEY (org_id, user_id)
);
CREATE INDEX IF NOT EXISTS org_members_user ON org_members(user_id);
-- Unidades de la estructura (facultades, carreras, materias…), en árbol
CREATE TABLE IF NOT EXISTS org_units (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  org_id     TEXT NOT NULL REFERENCES orgs(id),
  parent_id  INTEGER,
  depth      INTEGER NOT NULL,           -- 0 = primer nivel
  name       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS org_units_org ON org_units(org_id, depth);
-- Curso o paralelo: se entra con su código o enlace
CREATE TABLE IF NOT EXISTS courses (
  code       TEXT PRIMARY KEY,
  org_id     TEXT NOT NULL REFERENCES orgs(id),
  unit_id    INTEGER,                    -- materia (u otra unidad) a la que pertenece
  name       TEXT NOT NULL,
  term       TEXT,                       -- gestión: 1/2026, 2/2026…
  owner_id   TEXT NOT NULL REFERENCES users(id),
  approval   INTEGER NOT NULL DEFAULT 0, -- el docente aprueba a cada estudiante
  archived   INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS courses_org ON courses(org_id);
CREATE TABLE IF NOT EXISTS course_members (
  code      TEXT NOT NULL REFERENCES courses(code),
  user_id   TEXT NOT NULL REFERENCES users(id),
  role      TEXT NOT NULL,               -- docente | auxiliar | estudiante
  status    TEXT NOT NULL,               -- activo | pendiente
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (code, user_id)
);
CREATE INDEX IF NOT EXISTS course_members_user ON course_members(user_id);
-- Bancos de preguntas de cada docente dentro de su institución
CREATE TABLE IF NOT EXISTS banks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  org_id     TEXT NOT NULL REFERENCES orgs(id),
  owner_id   TEXT NOT NULL REFERENCES users(id),
  name       TEXT NOT NULL,
  unit_id    INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS bank_questions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  bank_id    INTEGER NOT NULL REFERENCES banks(id),
  level      INTEGER NOT NULL,           -- 1 fácil · 2 medio · 3 difícil
  topic      TEXT,
  q          TEXT NOT NULL,
  opts       TEXT NOT NULL,              -- JSON, la correcta es la de índice answer
  answer     INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS bank_questions_bank ON bank_questions(bank_id);
-- A quién va dirigido cada concurso o cuestionario, y sus preguntas congeladas
CREATE TABLE IF NOT EXISTS contest_scope (
  code        TEXT PRIMARY KEY REFERENCES contests(code),
  kind        TEXT NOT NULL,             -- concurso | cuestionario
  audience    TEXT NOT NULL,             -- publico | enlace | org | curso
  org_id      TEXT,
  course_code TEXT,
  bank_id     INTEGER,
  partial     TEXT,                      -- Práctica, Primer parcial…
  pool        TEXT,                      -- JSON con las preguntas del banco al crear
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS contest_scope_course ON contest_scope(course_code);
CREATE INDEX IF NOT EXISTS contest_scope_org ON contest_scope(org_id);

-- ============================================================
-- The Final Test · empresas, marcas e invitados
-- ============================================================
-- Marca pública de una institución o empresa: su página (?marca=slug),
-- su color y su logo, para compartir convocatorias con QR.
CREATE TABLE IF NOT EXISTS org_brand (
  org_id      TEXT PRIMARY KEY REFERENCES orgs(id),
  slug        TEXT NOT NULL UNIQUE,
  color       TEXT,
  logo        TEXT,                     -- imagen pequeña en data URL
  tagline     TEXT,
  description TEXT,
  website     TEXT,
  updated_at  INTEGER NOT NULL
);
-- Altas de administración o docencia por correo: se aplican cuando esa
-- persona entra con Google.
CREATE TABLE IF NOT EXISTS org_invites (
  org_id     TEXT NOT NULL REFERENCES orgs(id),
  email      TEXT NOT NULL,
  role       TEXT NOT NULL,
  invited_by TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (org_id, email)
);
CREATE INDEX IF NOT EXISTS org_invites_email ON org_invites(email);
-- Opciones de una convocatoria: si admite jugadores invitados
CREATE TABLE IF NOT EXISTS contest_options (
  code       TEXT PRIMARY KEY REFERENCES contests(code),
  guests     INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
-- Jugadores invitados: sin Google, verificados con un código por SMS o
-- correo. Su usuario se deriva del contacto, así que un mismo teléfono o
-- correo es siempre la misma persona (una participación por convocatoria).
CREATE TABLE IF NOT EXISTS guests (
  user_id     TEXT PRIMARY KEY REFERENCES users(id),
  channel     TEXT NOT NULL,            -- sms | email
  contact     TEXT NOT NULL,            -- teléfono o correo normalizado
  verified_by TEXT NOT NULL,            -- prueba (códigos ficticios) | sms | email
  created_at  INTEGER NOT NULL,
  verified_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS guests_contact ON guests(contact);
-- Códigos de verificación pendientes
CREATE TABLE IF NOT EXISTS verify_codes (
  id         TEXT PRIMARY KEY,
  channel    TEXT NOT NULL,
  contact    TEXT NOT NULL,
  code_hash  TEXT NOT NULL,
  data       TEXT NOT NULL,             -- nombre, fecha de nacimiento, consentimientos
  ip         TEXT,
  attempts   INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  used_at    INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS verify_codes_contact ON verify_codes(contact, created_at);
CREATE INDEX IF NOT EXISTS verify_codes_ip ON verify_codes(ip, created_at);
-- Consentimiento para que una institución o empresa contacte a un participante
CREATE TABLE IF NOT EXISTS contact_consents (
  user_id    TEXT NOT NULL REFERENCES users(id),
  org_id     TEXT NOT NULL REFERENCES orgs(id),
  marketing  INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, org_id)
);
-- Usuarios bloqueados por la administración de la plataforma
CREATE TABLE IF NOT EXISTS user_blocks (
  user_id    TEXT PRIMARY KEY,
  reason     TEXT,
  blocked_by TEXT,
  created_at INTEGER NOT NULL
);

-- ============================================================
-- The Final Test · salas de juego en vivo
-- ============================================================
-- Cada sala vive en un Durable Object; aquí queda su ficha para
-- listarlas, controlar el acceso y sacar métricas.
CREATE TABLE IF NOT EXISTS salas (
  code       TEXT PRIMARY KEY,
  juego      TEXT NOT NULL,
  host_id    TEXT NOT NULL REFERENCES users(id),
  org_id     TEXT,
  acceso     TEXT NOT NULL,             -- libre | invitados | cuenta
  titulo     TEXT,
  premio     TEXT,
  estado     TEXT NOT NULL,             -- espera | terminada
  jugadores  INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  ended_at   INTEGER
);
CREATE INDEX IF NOT EXISTS salas_host ON salas(host_id, created_at);
CREATE INDEX IF NOT EXISTS salas_org ON salas(org_id, created_at);
-- Resultado de cada participante al terminar una partida
CREATE TABLE IF NOT EXISTS sala_jugadores (
  code       TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  nombre     TEXT,
  puesto     INTEGER,
  puntos     INTEGER,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (code, user_id)
);

-- ============================================================
-- The Final Test · trivia sin repetir y por áreas
-- ============================================================
-- Qué preguntas del banco general ha visto cada jugador (quien = id del
-- usuario) o ha usado cada organizador en sus salas (quien = "org:ID" o
-- "host:ID"). Al armar una partida se evitan las de los últimos 60 días.
CREATE TABLE IF NOT EXISTS preguntas_vistas (
  quien    TEXT NOT NULL,
  qid      TEXT NOT NULL,
  visto_at INTEGER NOT NULL,
  PRIMARY KEY (quien, qid)
);
CREATE INDEX IF NOT EXISTS preguntas_vistas_fecha ON preguntas_vistas(quien, visto_at);
-- Secuencia de preguntas de cada participante de un concurso, fijada al
-- empezar: así no cambia aunque el banco se amplíe con el concurso abierto.
CREATE TABLE IF NOT EXISTS contest_seq (
  code       TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  qids       TEXT NOT NULL,             -- JSON: ["q<id>", "m<nivel>", …]
  created_at INTEGER NOT NULL,
  PRIMARY KEY (code, user_id)
);
-- Áreas temáticas elegidas para un concurso (si no hay fila: todas)
CREATE TABLE IF NOT EXISTS contest_areas (
  code  TEXT PRIMARY KEY,
  areas TEXT NOT NULL                   -- JSON: ["bol", "his", …]
);

-- ============================================================
-- The Final Test · Educativo: prácticas, grupos y alta masiva
-- ============================================================
-- Opciones de un cuestionario de curso: examen (un intento, nota al
-- cierre) o práctica (intentos ilimitados, corrección al momento), y
-- a qué grupo del curso va dirigido (NULL: a todo el curso).
CREATE TABLE IF NOT EXISTS cuestionario_opciones (
  code     TEXT PRIMARY KEY,
  modo     TEXT NOT NULL DEFAULT 'examen',   -- examen | practica
  grupo_id INTEGER,
  explica  INTEGER NOT NULL DEFAULT 0        -- explicaciones con IA en la práctica (plan Pro)
);
-- Cada intento de una práctica
CREATE TABLE IF NOT EXISTS practica_intentos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  code       TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  aciertos   INTEGER NOT NULL,
  total      INTEGER NOT NULL,
  ms         INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS practica_intentos_user ON practica_intentos(code, user_id);
-- Grupos dentro de un curso (laboratorio, turno…); cada estudiante en uno como mucho
CREATE TABLE IF NOT EXISTS course_groups (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  code       TEXT NOT NULL,
  name       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS course_groups_code ON course_groups(code);
CREATE TABLE IF NOT EXISTS course_group_members (
  code     TEXT NOT NULL,
  user_id  TEXT NOT NULL,
  group_id INTEGER NOT NULL,
  PRIMARY KEY (code, user_id)
);
-- Alta masiva: estudiantes dados de alta por correo que aún no han entrado
CREATE TABLE IF NOT EXISTS course_invites (
  code         TEXT NOT NULL,
  email        TEXT NOT NULL,
  name         TEXT,
  student_code TEXT,
  invited_by   TEXT,
  created_at   INTEGER NOT NULL,
  PRIMARY KEY (code, email)
);
CREATE INDEX IF NOT EXISTS course_invites_email ON course_invites(email);

-- ============================================================
-- The Final Test · plan Pro y ayudas con IA
-- ============================================================
-- Plan de cada institución o empresa: lo activa la administración de la
-- plataforma (gratis | pro), con un límite mensual de usos de IA.
CREATE TABLE IF NOT EXISTS org_planes (
  org_id     TEXT PRIMARY KEY,
  plan       TEXT NOT NULL DEFAULT 'gratis',
  cuota      INTEGER NOT NULL DEFAULT 0,      -- usos de IA al mes
  hasta      INTEGER,                         -- fin del plan (ms); NULL = sin fecha
  nota       TEXT,
  updated_at INTEGER NOT NULL,
  updated_by TEXT
);
-- Usos de IA por institución y mes («2026-09»)
CREATE TABLE IF NOT EXISTS ia_uso (
  org_id TEXT NOT NULL,
  mes    TEXT NOT NULL,
  usos   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (org_id, mes)
);
-- Explicaciones generadas para las prácticas (se reutilizan)
CREATE TABLE IF NOT EXISTS ia_explicaciones (
  clave      TEXT PRIMARY KEY,               -- b<id de pregunta del banco> | g<id del banco general>
  texto      TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- =========================================================
-- Mis preguntas: bancos personales para jugar (retos y trivia en vivo)
-- Los bancos de las instituciones educativas no se usan en juegos.
-- =========================================================
CREATE TABLE IF NOT EXISTS mis_bancos (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id   TEXT NOT NULL REFERENCES users(id),
  name       TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS mis_bancos_owner ON mis_bancos(owner_id);
CREATE TABLE IF NOT EXISTS mis_preguntas (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  banco_id   INTEGER NOT NULL,
  q          TEXT NOT NULL,
  opts       TEXT NOT NULL,                  -- JSON; la correcta es la de answer
  answer     INTEGER NOT NULL DEFAULT 0,
  level      INTEGER NOT NULL DEFAULT 1,
  topic      TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS mis_preguntas_banco ON mis_preguntas(banco_id);
-- Preguntas propias de un reto de trivia, congeladas al crearlo
CREATE TABLE IF NOT EXISTS reto_preguntas (
  event_code TEXT PRIMARY KEY,
  fuente     TEXT NOT NULL,                  -- m<id> banco personal | b<id> banco de empresa
  nombre     TEXT,
  pool       TEXT NOT NULL                   -- JSON [[pregunta,[correcta,otra,…]],…]
);

-- =========================================================
-- Tipos de pregunta, imágenes y desarrollo (bancos de las instituciones)
-- =========================================================
CREATE TABLE IF NOT EXISTS bank_question_extra (
  question_id INTEGER PRIMARY KEY,           -- bank_questions.id
  tipo        TEXT NOT NULL DEFAULT 'opcion', -- opcion | vf | numerica | abierta
  num         TEXT,                          -- JSON {v, tol} de las numéricas
  imagen      TEXT,                          -- id en preguntas_imagenes (enunciado)
  opt_imgs    TEXT,                          -- JSON [id|null] alineado con opts
  desarrollo  TEXT                           -- resolución paso a paso
);
CREATE TABLE IF NOT EXISTS preguntas_imagenes (
  id         TEXT PRIMARY KEY,               -- 20 caracteres al azar
  org_id     TEXT,
  owner_id   TEXT NOT NULL,
  tipo       TEXT NOT NULL,                  -- image/jpeg | image/png | image/webp
  data       TEXT NOT NULL,                  -- base64
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS preguntas_imagenes_owner ON preguntas_imagenes(owner_id, created_at);
-- Respuestas escritas de los cuestionarios: numéricas (corregidas solas) y de
-- texto libre (pendientes hasta que el docente las califica)
CREATE TABLE IF NOT EXISTS contest_textos (
  code         TEXT NOT NULL,
  user_id      TEXT NOT NULL,
  idx          INTEGER NOT NULL,
  texto        TEXT NOT NULL,
  estado       TEXT NOT NULL,                -- pendiente | correcta | incorrecta
  comentario   TEXT,
  revisado_por TEXT,
  revisado_at  INTEGER,
  created_at   INTEGER NOT NULL,
  PRIMARY KEY (code, user_id, idx)
);

-- =========================================================
-- Repaso público (ingreso, nivelación) con códigos de acceso
-- =========================================================
CREATE TABLE IF NOT EXISTS repasos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  bank_id       INTEGER NOT NULL,
  org_id        TEXT,
  titulo        TEXT NOT NULL,
  descripcion   TEXT,
  n             INTEGER NOT NULL DEFAULT 10,   -- preguntas por intento
  origen        TEXT NOT NULL DEFAULT 'institucion', -- institucion | plataforma
  publicado_por TEXT NOT NULL,
  activo        INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS repaso_codigos (
  codigo     TEXT PRIMARY KEY,                 -- 10 caracteres
  repaso_id  INTEGER,                          -- un repaso, o
  org_id     TEXT,                             -- todos los de una institución (ambos nulos: todos)
  dias       INTEGER NOT NULL,                 -- días de acceso que da
  usos_max   INTEGER NOT NULL DEFAULT 1,
  usos       INTEGER NOT NULL DEFAULT 0,
  nota       TEXT,                             -- p. ej. «Promoción feria 2026»
  creado_por TEXT NOT NULL,
  vence      INTEGER,                          -- hasta cuándo se puede canjear
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS repaso_accesos (
  user_id    TEXT NOT NULL,
  alcance    TEXT NOT NULL,                    -- r<repaso> | o<institución> | todo
  hasta      INTEGER NOT NULL,
  codigo     TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, alcance)
);
CREATE TABLE IF NOT EXISTS repaso_intentos (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  repaso_id    INTEGER NOT NULL,
  user_id      TEXT NOT NULL,
  plan         TEXT NOT NULL,                  -- JSON [{id, orden}]
  respuestas   TEXT NOT NULL DEFAULT '{}',     -- JSON {qid: {ok, tema}}
  aciertos     INTEGER NOT NULL DEFAULT 0,
  total        INTEGER NOT NULL,
  created_at   INTEGER NOT NULL,
  terminado_at INTEGER
);
CREATE INDEX IF NOT EXISTS repaso_intentos_user ON repaso_intentos(user_id, repaso_id, created_at);

-- =========================================================
-- Competencias de juego rápido de empresas (campañas) con premios y cupones
-- =========================================================
CREATE TABLE IF NOT EXISTS campanas (
  code          TEXT PRIMARY KEY,
  org_id        TEXT NOT NULL,
  owner_id      TEXT NOT NULL,
  nombre        TEXT NOT NULL,
  descripcion   TEXT,
  juego         TEXT NOT NULL,                -- trivia | memoria | calculo | reflejos | numeros
  intentos      INTEGER NOT NULL DEFAULT 3,   -- por persona (0 = ilimitados); cuenta el mejor
  publico       INTEGER NOT NULL DEFAULT 1,   -- aparece en la página de la marca
  invitados     INTEGER NOT NULL DEFAULT 1,   -- admite invitados verificados
  ranking       INTEGER NOT NULL DEFAULT 1,   -- ranking visible mientras está abierta
  premios       TEXT,                         -- JSON [{desde, hasta, texto}] por puesto
  umbral        INTEGER,                      -- puntaje para el premio por puntaje
  umbral_premio TEXT,
  seed          INTEGER NOT NULL,
  starts_at     INTEGER NOT NULL,
  ends_at       INTEGER NOT NULL,
  cerrada_at    INTEGER,
  premiados_at  INTEGER,
  created_at    INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS campanas_org ON campanas(org_id, ends_at);
CREATE TABLE IF NOT EXISTS campana_intentos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  n           INTEGER NOT NULL,               -- número de intento de esa persona
  seed        INTEGER NOT NULL,
  started_at  INTEGER NOT NULL,
  finished_at INTEGER,
  score       INTEGER,
  seconds     INTEGER,
  created_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS campana_intentos_code ON campana_intentos(code, user_id);
CREATE TABLE IF NOT EXISTS campana_cupones (
  codigo       TEXT PRIMARY KEY,              -- 8 caracteres
  code         TEXT NOT NULL,
  user_id      TEXT NOT NULL,
  tipo         TEXT NOT NULL,                 -- puesto | umbral
  puesto       INTEGER,
  premio       TEXT NOT NULL,
  created_at   INTEGER NOT NULL,
  canjeado_at  INTEGER,
  canjeado_por TEXT
);
CREATE INDEX IF NOT EXISTS campana_cupones_code ON campana_cupones(code, user_id);

-- =========================================================
-- Competencias sin fin (maratón): memoria sin fin, sudoku y Axioma
-- Se juega hasta perder (sin vidas o sin reloj) y el servidor comprueba cada paso.
-- =========================================================
CREATE TABLE IF NOT EXISTS campana_maraton (
  code      TEXT PRIMARY KEY,                     -- la campaña
  reglas    TEXT NOT NULL,                        -- JSON {vidas, reloj (min), extra (s por tablero)}
  tableros  TEXT                                  -- JSON: sudokus o tableros de Axioma, con su solución
);
CREATE TABLE IF NOT EXISTS campana_progreso (
  intento_id INTEGER PRIMARY KEY,                 -- la partida en juego (campana_intentos.id)
  code       TEXT NOT NULL,
  estado     TEXT NOT NULL,                       -- JSON: vidas, puntos, tablero actual…
  vence_at   INTEGER NOT NULL,                    -- cuándo se acaba sola (reloj o inactividad)
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS campana_progreso_code ON campana_progreso(code, vence_at);

-- =========================================================
-- Ajustes de la plataforma que se cambian desde su panel (p. ej. el proveedor
-- y el modelo de IA). Las claves de los servicios NO van aquí: son Secrets.
-- =========================================================
CREATE TABLE IF NOT EXISTS ajustes_plataforma (
  clave      TEXT PRIMARY KEY,
  valor      TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  updated_by TEXT
);

-- =========================================================
-- Datos que da cada estudiante al unirse a un curso: nombre completo y teléfono
-- (el registro o código de estudiante, opcional, sigue en org_members).
-- =========================================================
CREATE TABLE IF NOT EXISTS alumno_datos (
  org_id     TEXT NOT NULL,
  user_id    TEXT NOT NULL,
  nombre     TEXT,
  telefono   TEXT,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (org_id, user_id)
);

-- ============================================================
-- The Final Test · perfiles de la plataforma y grupos de amigos
-- ============================================================
-- Quien entra con Google es jugador. La administración de la plataforma
-- (PLATFORM_ADMINS) da por correo el perfil «educativo» o «empresas»;
-- también guarda aquí las solicitudes. estado: activo | solicitado | rechazado | retirado
CREATE TABLE IF NOT EXISTS perfiles_plataforma (
  email        TEXT NOT NULL,             -- en minúsculas; vale aunque todavía no haya entrado
  perfil       TEXT NOT NULL,             -- educativo | empresas
  estado       TEXT NOT NULL,
  nota         TEXT,                      -- institución, cargo o teléfono (solicitud o nota de la administración)
  user_id      TEXT,                      -- quien lo solicitó
  otorgado_por TEXT,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL,
  PRIMARY KEY (email, perfil)
);
CREATE INDEX IF NOT EXISTS perfiles_estado ON perfiles_plataforma(estado, updated_at);
-- Grupos de amigos: un código para unirse y un ranking de la semana
CREATE TABLE IF NOT EXISTS grupos (
  code       TEXT PRIMARY KEY,
  nombre     TEXT NOT NULL,
  owner_id   TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS grupos_owner ON grupos(owner_id);
CREATE TABLE IF NOT EXISTS grupo_miembros (
  grupo     TEXT NOT NULL,
  user_id   TEXT NOT NULL,
  joined_at INTEGER NOT NULL,
  PRIMARY KEY (grupo, user_id)
);
CREATE INDEX IF NOT EXISTS grupo_miembros_user ON grupo_miembros(user_id);

-- ============================================================
-- The Final Test · Granja Express: la granja del día
-- ============================================================
-- Una fila por persona y día: su mejor partida (repetida y comprobada por
-- el servidor) y la partida abierta (started_at) mientras se juega.
CREATE TABLE IF NOT EXISTS granja_dia (
  user_id    TEXT NOT NULL,
  day        INTEGER NOT NULL,          -- número del día (el mismo que el reto diario)
  best       INTEGER,                   -- mejores monedas (NULL hasta terminar una)
  seconds    INTEGER NOT NULL DEFAULT 0,
  entregas   INTEGER NOT NULL DEFAULT 0,
  nivel      INTEGER NOT NULL DEFAULT 0,
  intentos   INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER,                   -- partida en curso (ms)
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS granja_dia_rank ON granja_dia(day, best, updated_at);

-- ============================================================
-- The Final Test · Puertas de Color: reto del día y progreso
-- ============================================================
-- El tablero del día se genera una vez (public/bloques-motor.js) y queda aquí.
CREATE TABLE IF NOT EXISTS bloques_nivel (
  day        INTEGER PRIMARY KEY,
  data       TEXT NOT NULL              -- el tablero en JSON (con su solución)
);
CREATE TABLE IF NOT EXISTS bloques_dia (
  user_id    TEXT NOT NULL,
  day        INTEGER NOT NULL,
  best       INTEGER,                   -- menos jugadas (NULL hasta resolverlo)
  seconds    INTEGER NOT NULL DEFAULT 0,
  intentos   INTEGER NOT NULL DEFAULT 0,
  started_at INTEGER,                   -- intento en curso (ms)
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS bloques_dia_rank ON bloques_dia(day, best, seconds, updated_at);
-- niveles, estrellas y ajustes de cada cuenta (para no perder el progreso)
CREATE TABLE IF NOT EXISTS bloques_prog (
  user_id    TEXT PRIMARY KEY,
  data       TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- ============================================================
-- Turbo Neón y Rescate Peludo: progreso guardado en la cuenta
-- ============================================================
CREATE TABLE IF NOT EXISTS juego_prog (
  user_id    TEXT NOT NULL,
  juego      TEXT NOT NULL,
  data       TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, juego)
);

-- ============================================================
-- The Final Test · Ciudad Saber: ciudades en mundos infinitos
-- ============================================================
-- Un mundo es una semilla de terreno donde cada persona tiene su ciudad en una
-- ranura (en espiral) y las demás son sus vecinas. «ABIERTO» es el mundo de
-- todos; los desafíos de ciudad de un curso son mundos propios con fechas.
CREATE TABLE IF NOT EXISTS ciudad_mundos (
  code       TEXT PRIMARY KEY,          -- «ABIERTO» o un código de 6 letras
  nombre     TEXT NOT NULL,
  tipo       TEXT NOT NULL,             -- abierto | curso
  ref        TEXT,                      -- el curso (courses.code) del desafío
  seed       INTEGER NOT NULL,          -- semilla del terreno
  owner_id   TEXT,
  meta       TEXT,                      -- objetivos del desafío (JSON: pob, fel, con)
  starts_at  INTEGER,
  ends_at    INTEGER,                   -- después solo se puede mirar
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ciudad_mundos_ref ON ciudad_mundos(ref);
-- Una ciudad por persona y mundo: el estado comprobado por el servidor y el
-- tramo abierto (seg_seed, seg_at) que se repite al guardar.
CREATE TABLE IF NOT EXISTS ciudad_ciudades (
  mundo        TEXT NOT NULL,
  user_id      TEXT NOT NULL,
  slot         INTEGER NOT NULL,
  nombre       TEXT,
  estado       TEXT,                    -- NULL hasta el primer guardado
  puntaje      INTEGER NOT NULL DEFAULT 0,
  poblacion    INTEGER NOT NULL DEFAULT 0,
  felicidad    INTEGER NOT NULL DEFAULT 0,
  conocimiento INTEGER NOT NULL DEFAULT 0,
  temas        TEXT,                    -- JSON {tema:[aciertos,intentos]}
  segundos     INTEGER NOT NULL DEFAULT 0,
  seg_seed     INTEGER,
  seg_at       INTEGER,
  updated_at   INTEGER NOT NULL,
  PRIMARY KEY (mundo, user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS ciudad_slot ON ciudad_ciudades(mundo, slot);
CREATE INDEX IF NOT EXISTS ciudad_rank ON ciudad_ciudades(mundo, puntaje);
CREATE INDEX IF NOT EXISTS ciudad_user ON ciudad_ciudades(user_id);
-- La primera respuesta a cada pregunta del tramo: la que vale al repetirlo.
CREATE TABLE IF NOT EXISTS ciudad_respuestas (
  mundo   TEXT NOT NULL,
  user_id TEXT NOT NULL,
  seg     INTEGER NOT NULL,
  qid     TEXT NOT NULL,
  o       INTEGER NOT NULL,
  ok      INTEGER NOT NULL,
  at      INTEGER NOT NULL,
  PRIMARY KEY (mundo, user_id, seg, qid)
);

-- ============================================================
-- The Final Test · Matemática Montessori
-- ============================================================
-- Perfiles de niñas y niños de una cuenta (apodo, animalito, etapa y el
-- avance por concepto). El juego los guarda también en el dispositivo; aquí
-- se copian para usarlos en otros dispositivos (gana la versión más nueva).
CREATE TABLE IF NOT EXISTS mate_perfiles (
  user_id    TEXT NOT NULL,             -- la cuenta del adulto
  id         TEXT NOT NULL,             -- id del perfil (lo crea el dispositivo)
  nombre     TEXT NOT NULL,             -- apodo
  avatar     TEXT,
  etapa      INTEGER NOT NULL DEFAULT 0,
  datos      TEXT NOT NULL,             -- JSON: prog, refl, dias…
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
);
-- Explicaciones con IA usadas por día y cuenta (límite MATE_IA_DIA).
CREATE TABLE IF NOT EXISTS mate_ia (
  user_id TEXT NOT NULL,
  dia     TEXT NOT NULL,                -- AAAA-MM-DD (UTC)
  usos    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, dia)
);
