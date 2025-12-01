'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './register.module.css';

export default function AuthPage() {
  const router = useRouter();

  const [mode, setMode] = useState('login');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  // --------- LOGIN ---------
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // --------- REGISTRO (MODIFICADO) ---------
  const [registro, setRegistro] = useState({
    email_institucional: '',
    password: '',
    nombre: '',
    fecha_nacimiento: '', // <--- CAMBIO: De 'edad' a 'fecha_nacimiento'
    genero: '',
    ubicacion_domicilio: '',
    semestre_minimo: '',
  });

  const [dbCourses, setDbCourses] = useState([]);
  const [selectedCursoId, setSelectedCursoId] = useState('');

  const handleChangeRegistro = (e) => {
    const { name, value } = e.target;
    setRegistro((prev) => ({ ...prev, [name]: value }));
  };

  // Helper para calcular edad en el frontend (para validación)
  const calcularEdadFront = (fechaString) => {
    const hoy = new Date();
    const nacimiento = new Date(fechaString);
    let edad = hoy.getFullYear() - nacimiento.getFullYear();
    const mes = hoy.getMonth() - nacimiento.getMonth();
    if (mes < 0 || (mes === 0 && hoy.getDate() < nacimiento.getDate())) {
      edad--;
    }
    return edad;
  };

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await fetch(`${API_URL}/api/courses`);
        const data = await res.json();
        if (data.ok) setDbCourses(data.courses);
        else console.error("Error fetching courses:", data.error);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCourses();
  }, []);

  // LOGIN (Sin muchos cambios, solo recibe el user)
  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!loginEmail || !loginPassword) {
      setErrorMsg('Debe ingresar correo institucional y contraseña.');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email_institucional: loginEmail,
          password: loginPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Error en inicio de sesión');
      }

      const user = data.user;
      // user ahora trae .edad (calculada) y .fecha_nacimiento

      if (typeof window !== 'undefined') {
        window.localStorage.setItem('cocktail_user', JSON.stringify(user));
        window.localStorage.setItem('userId', user.id.toString());
      }

      const rol = (user.rol || '').toUpperCase();

      if (rol === 'ADMIN') {
        router.push('/admin');
      } else {
        try {
          const prefRes = await fetch(`${API_URL}/api/preferences/${user.id}`);
          const prefData = await prefRes.json();

          if (prefData.ok && prefData.preferences) {
            router.push('/catalog');
          } else {
            router.push('/form');
          }
        } catch (prefError) {
          console.error("Error verificando preferencias", prefError);
          router.push('/form'); 
        }
      }

    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  // ------------------ REGISTRO (LOGICA CORREGIDA) ------------------
  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validar campos vacíos
    if (
      !registro.nombre ||
      !registro.email_institucional ||
      !registro.password ||
      !registro.fecha_nacimiento ||
      !registro.genero ||
      !registro.ubicacion_domicilio ||
      !registro.semestre_minimo ||
      !selectedCursoId
    ) {
      setErrorMsg("Todos los campos son obligatorios y debe seleccionar un curso.");
      return;
    }

    // Validar contraseña
    if (registro.password.length < 8) {
      setErrorMsg("La contraseña debe tener al menos 8 caracteres.");
      return;
    }

    // Validar edad
    const edadCalculada = calcularEdadFront(registro.fecha_nacimiento);
    if (edadCalculada < 18) {
      setErrorMsg("Debes tener al menos 18 años para registrarte.");
      return;
    }

    // ---------------------------------------------------------
    // PASO CLAVE: BUSCAR EL NRC USANDO EL ID SELECCIONADO
    // ---------------------------------------------------------
    const cursoEncontrado = dbCourses.find(c => String(c.id) === String(selectedCursoId));
    const nrcEnviar = cursoEncontrado ? cursoEncontrado.nrc : null;

    if (!nrcEnviar) {
        setErrorMsg("Error: No se pudo identificar el NRC del curso seleccionado.");
        return;
    }

    try {
      setLoading(true);
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email_institucional: registro.email_institucional,
          password: registro.password,
          nombre: registro.nombre,
          fecha_nacimiento: registro.fecha_nacimiento,
          genero: registro.genero,
          ubicacion_domicilio: registro.ubicacion_domicilio,
          semestre_minimo: Number(registro.semestre_minimo),
          
          // CAMBIO AQUÍ: Enviamos 'nrc' en lugar de 'curso_id'
          nrc: nrcEnviar 
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Error en registro");
      }

      setMode("login");
      setLoginEmail(registro.email_institucional);
      setLoginPassword("");
      setSuccessMsg(
        "Cuenta creada correctamente. Ahora puede iniciar sesión con sus credenciales."
      );
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || "Error al registrar usuario");
    } finally {
      setLoading(false);
    }
  };
  
  // Obtener la fecha máxima permitida (hoy - 18 años) para el atributo 'max' del input date
  const fechaMaxima = new Date();
  fechaMaxima.setFullYear(fechaMaxima.getFullYear() - 18);
  const fechaMaxStr = fechaMaxima.toISOString().split('T')[0];

  return (
    <div className={styles.pageContainer}>
      <main className={styles.mainContent}>
        <div className={styles.authContainer}>
          <div className={styles.authCard}>
            <h1 className={styles.authTitle}>
              {mode === 'login'
                ? 'Iniciar sesión en Banana\'s Cocktails'
                : 'Crear cuenta en Banana\'s Cocktails'}
            </h1>
            <p className={styles.authSubtitle}>
              {mode === "login"
                ? "Ingresa con tu correo institucional y contraseña 🍹"
                : "Tu información será tratada de forma confidencial y se usará para personalizar tus recomendaciones de cócteles 🍸"}
            </p>

            {errorMsg && <div className={styles.errorMessage}>{errorMsg}</div>}
            {successMsg && <div className={styles.successMessage}>{successMsg}</div>}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className={styles.authForm}>
                 {/* ... Inputs de Login (Iguales) ... */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>Correo institucional</label>
                  <input
                    type="email"
                    className={styles.input}
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="tucorreo@institucion.edu"
                  />
                </div>
                <div className={styles.inputGroup}>
                  <label className={styles.label}>Contraseña</label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className={styles.input}
                  />
                </div>
                <button type="submit" disabled={loading} className={styles.button}>
                  {loading ? 'Ingresando...' : 'Iniciar sesión'}
                </button>
                <p className={styles.switchMode}>
                  ¿Aún no tienes cuenta?{' '}
                  <button
                    type="button"
                    className={styles.linkButton}
                    onClick={() => {
                      setMode('register');
                      setErrorMsg(null);
                    }}
                  >
                    Crear cuenta
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} className={styles.authForm}>
                <div className={styles.inputGroup}>
                  <label className={styles.label}>Nombre completo</label>
                  <input
                    type="text"
                    name="nombre"
                    value={registro.nombre}
                    onChange={handleChangeRegistro}
                    className={styles.input}
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label}>Correo institucional</label>
                  <input
                    type="email"
                    name="email_institucional"
                    value={registro.email_institucional}
                    onChange={handleChangeRegistro}
                    className={styles.input}
                    placeholder="tucorreo@institucion.edu"
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label}>Contraseña</label>
                  <input
                    type="password"
                    name="password"
                    value={registro.password}
                    onChange={handleChangeRegistro}
                    className={styles.input}
                  />
                </div>

                <div className={styles.gridTwo}>
                  {/* --- CAMBIO: INPUT DATE --- */}
                  <div className={styles.inputGroup}>
                    <label className={styles.label}>Fecha de Nacimiento</label>
                    <input
                      type="date"
                      name="fecha_nacimiento"
                      value={registro.fecha_nacimiento}
                      onChange={handleChangeRegistro}
                      max={fechaMaxStr} // Opcional: impide seleccionar fechas de menores de 18 en el calendario
                      className={styles.input}
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <div className={styles.labelWithHelper}>
                      <label className={styles.label}>Semestre mínimo</label>
                      <span className={styles.helper}>ℹ️</span>
                    </div>
                    <select
                      name="semestre_minimo"
                      value={registro.semestre_minimo}
                      onChange={handleChangeRegistro}
                      className={styles.input}
                    >
                      <option value="">Selecciona</option>
                      {[1,2,3,4,5,6,7,8].map((n) => (
                        <option key={n} value={n}>{n}° semestre</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Resto de campos (Genero, Ubicacion, Curso) igual que antes */}
                <div className={styles.inputGroup}>
                  <label className={styles.label}>Género</label>
                  <select
                    name="genero"
                    value={registro.genero}
                    onChange={handleChangeRegistro}
                    className={styles.input}
                  >
                    <option value="">Selecciona una opción</option>
                    <option value="masculino">Masculino</option>
                    <option value="femenino">Femenino</option>
                  </select>
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label}>Ubicación de domicilio</label>
                  <input
                    type="text"
                    name="ubicacion_domicilio"
                    value={registro.ubicacion_domicilio}
                    onChange={handleChangeRegistro}
                    className={styles.input}
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label className={styles.label}>Seleccione su curso</label>
                  <select
                    value={selectedCursoId}
                    onChange={(e) => setSelectedCursoId(e.target.value)}
                    className={styles.input}
                  >
                    <option value="">-- Seleccione un curso --</option>
                    {dbCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nrc} - {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button type="submit" disabled={loading} className={styles.button}>
                  {loading ? 'Creando cuenta...' : 'Crear cuenta'}
                </button>
                
                <p className={styles.switchMode}>
                    ¿Ya tienes cuenta?{' '}
                    <button
                      type="button"
                      className={styles.linkButton}
                      onClick={() => {
                        setMode('login');
                        setSuccessMsg(null);
                      }}
                    >
                      Iniciar sesión
                    </button>
                  </p>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}