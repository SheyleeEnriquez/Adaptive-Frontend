'use client';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import h337 from 'heatmap.js'; 
import ScenarioViewer from '../components/ScenarioViewer';
import styles from '../catalog/catalog.module.css'; 
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../components/ProtectedRoute';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function AdminPage() {
  const router = useRouter();
  
  // --- ESTADOS DE NAVEGACIÓN ADMIN ---
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'courses'

  // --- ESTADOS DEL HEATMAP ---
  const [currentScenario, setCurrentScenario] = useState(1);
  const [allCocktails, setAllCocktails] = useState([]);
  const [heatmapInstance, setHeatmapInstance] = useState(null);
  const [reportHeatmapInstance, setReportHeatmapInstance] = useState(null);
  const [interactions, setInteractions] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(''); 
  const heatmapContainerRef = useRef(null);
  const catalogContainerRef = useRef(null);
  const reportCatalogContainerRef = useRef(null);

  // --- ESTADOS DE GESTIÓN DE CURSOS ---
  const [courses, setCourses] = useState([]);
  const [isLoadingCourses, setIsLoadingCourses] = useState(false);

  // --- ESTADOS DE REPORTES ---
const [reportNRCs, setReportNRCs] = useState([]);
const [selectedNRC, setSelectedNRC] = useState('');
const [nrcUsers, setNrcUsers] = useState([]);
const [selectedUser, setSelectedUser] = useState('');
const [selectedReportScenario, setSelectedReportScenario] = useState(1);
const [reportType, setReportType] = useState('heatmap'); // 'heatmap' | 'purchases'
const [purchaseData, setPurchaseData] = useState([]);
const [isLoadingReport, setIsLoadingReport] = useState(false);

  // --- DATOS MOCK ---
  const [dummyPreferences] = useState({
    cocktail_favorito_id: 1, 
    otros_cocktails_ids: [2, 3],
    gusto_acidos_o_cremosos: 'Cremoso',
    base_licor_favorita: 'Ron'
  }); 

  const handleLogout = (e) => {
    e.stopPropagation();
    localStorage.removeItem("userId");
    router.push('/'); 
  };

  // ---------------------------------------------
  // 1. CARGA INICIAL (Catálogo y Cursos)
  // ---------------------------------------------
  useEffect(() => {
    // Cargar catálogo de cocteles
    fetch(`${API_URL}/api/cocktails`)
      .then(res => res.json())
      .then(data => { 
        if (data.ok) setAllCocktails(data.cocktails); 
      })
      .catch(err => console.error("Error cargando cocteles:", err));

    // Cargar Cursos (Fetch real)
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      // Petición GET al endpoint de cursos
      const res = await fetch(`${API_URL}/api/courses`);
      const data = await res.json();
      
      // Asumiendo que tu API devuelve { ok: true, courses: [...] }
      if (data.ok && Array.isArray(data.courses)) {
        setCourses(data.courses);
      } else {
        console.error("La respuesta de cursos no es válida:", data);
      }
    } catch (error) {
      console.error("Error de red al cargar cursos:", error);
    }
  };

  const handleSaveCourses = async () => {
    setIsLoadingCourses(true);
    try {
      // Petición POST para guardar la configuración actualizada
      const res = await fetch(`${API_URL}/api/courses/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courses }),
      });
      
      const data = await res.json();
      
      if (data.ok) {
        alert("Cursos actualizados correctamente");
        // Refrescar la tabla para asegurar sincronización
        fetchCourses(); 
      } else {
        alert("Error al guardar en servidor: " + (data.message || 'Error desconocido'));
      }
    } catch (error) {
      console.error("Error guardando cursos", error);
      alert("Error de comunicación con el servidor");
    } finally {
      setIsLoadingCourses(false);
    }
  };

  const handleCourseScenarioChange = (courseId, newScenario) => {
    setCourses(prev => prev.map(c => 
      c.id === courseId ? { ...c, activeScenario: parseInt(newScenario) } : c
    ));
  };

  // Cargar NRCs disponibles
const fetchReportNRCs = async () => {
  try {
    const res = await fetch(`${API_URL}/api/courses`);
    const data = await res.json();
    if (data.ok && Array.isArray(data.courses)) {
      setReportNRCs(data.courses);
    }
  } catch (error) {
    console.error("Error cargando NRCs:", error);
  }
};
// ========================================
// LÓGICA DE REPORTES - HEATMAP POR USUARIO
// ========================================

// 1. Cargar NRCs cuando se accede a reportes
useEffect(() => {
  if (activeTab === 'reports') {
    fetchReportNRCs();
  }
}, [activeTab]);

// 2. Cargar usuarios cuando cambia el NRC seleccionado
useEffect(() => {
  if (selectedNRC) {
    fetchNRCUsers(selectedNRC);
  }
}, [selectedNRC]);

// 3. Cargar datos del heatmap cuando cambia usuario o escenario
useEffect(() => {
  if (activeTab === 'reports' && selectedUser && reportType === 'heatmap') {
    fetchUserHeatmap(selectedUser);
  }
}, [activeTab, selectedUser, selectedReportScenario, reportType]);

// 4. Cargar datos de compras cuando cambia usuario, escenario o tipo
useEffect(() => {
  if (activeTab === 'reports' && selectedUser && reportType === 'purchases') {
    fetchPurchaseReport(selectedUser, selectedReportScenario);
  }
}, [activeTab, selectedUser, selectedReportScenario, reportType]);

// Cargar usuarios de un NRC específico
const fetchNRCUsers = async (nrc) => {
  try {
    const res = await fetch(`${API_URL}/api/users/by-nrc/${nrc}`);
    const data = await res.json();
    if (data.ok && Array.isArray(data.users)) {
      setNrcUsers(data.users);
    }
  } catch (error) {
    console.error("Error cargando usuarios:", error);
  }
};

// Cargar datos de compras para el reporte
const fetchPurchaseReport = async (userId, scenario) => {
  setIsLoadingReport(true);
  try {
    const res = await fetch(`${API_URL}/api/purchases/report?userId=${userId}&scenario=${scenario}`);
    const data = await res.json();
    if (data.ok) {
      setPurchaseData(data.purchases || []);
    }
  } catch (error) {
    console.error("Error cargando reporte de compras:", error);
  } finally {
    setIsLoadingReport(false);
  }
};

// Handlers para cambios en los filtros
const handleNRCChange = (nrc) => {
  setSelectedNRC(nrc);
  setSelectedUser('');
  setNrcUsers([]);
  if (nrc) {
    fetchNRCUsers(nrc);
  }
};

const handleUserChange = (userId) => {
  setSelectedUser(userId);
  if (userId && reportType === 'purchases') {
    fetchPurchaseReport(userId, selectedReportScenario);
  }
};

const handleReportScenarioChange = (scenario) => {
  setSelectedReportScenario(scenario);
  if (selectedUser && reportType === 'purchases') {
    fetchPurchaseReport(selectedUser, scenario);
  }
};

  // ---------------------------------------------
  // 2. LÓGICA DEL HEATMAP (Solo activa si activeTab === 'dashboard')
  // ---------------------------------------------

  // Inicializar instancia de heatmap
  useEffect(() => {
    if (activeTab === 'dashboard' && heatmapContainerRef.current && !heatmapInstance) {
      heatmapContainerRef.current.innerHTML = "";

      const instance = h337.create({
        container: heatmapContainerRef.current,
        radius: 70, 
        maxOpacity: 0.6,
        minOpacity: 0,
        blur: 0.45,
        backgroundColor: 'rgba(0,0,0,0)',
        gradient: {
          '.15': '#0024FF',  // azul fuerte
          '.35': '#00A4FF',  // celeste
          '.55': '#00FFC8',  // turquesa
          '.70': '#F5FF4D',  // amarillo suave
          '.82': '#7CFF7C',  // verde claro
          '.90': '#FF8A5C',  // naranja suave
          '.97': '#FF0000'   // rojo fuerte
        }
      });

      setHeatmapInstance(instance);
    }
  }, [heatmapContainerRef, heatmapInstance, activeTab]);

  // Polling de datos cada 2s (SOLO SI ESTAMOS EN DASHBOARD)
useEffect(() => {
  if (activeTab !== 'dashboard') return;
  
  let isMounted = true;
  
  const fetchData = async () => {
  try {
    const ts = new Date().getTime();
    // Tu URL ya tiene el timestamp para evitar caché
    const url = `${API_URL}/api/heatmap?page=/catalog&scenario=${currentScenario}&mode=raw&t=${ts}`;
    
    // --- CÓDIGO CORREGIDO ---
    // Eliminamos { cache: 'no-store' } para no disparar el error de CORS
    const res = await fetch(url, {
      method: 'GET' 
    });
    // ------------------------

    console.log('✅ Response status:', res.status);
    
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    
    const data = await res.json();
    
    if (data.ok && isMounted) {
      setLastUpdate(new Date().toLocaleTimeString());
      setInteractions(data.points || []);
    }
  } catch (e) { 
    console.error('❌ Error fetching heatmap:', e);
    console.error('❌ Error completo:', JSON.stringify(e, null, 2));
  }
};
  
  fetchData();
  const intervalId = setInterval(fetchData, 2000);
  
  return () => {
    isMounted = false;
    clearInterval(intervalId);
  };
}, [currentScenario, activeTab]);

  // useEffect para manejar el heatmap general en el dashboard
// useEffect para manejar el heatmap general en el dashboard
  useEffect(() => {
    if (activeTab !== 'dashboard') return;
    if (!heatmapInstance || !catalogContainerRef.current) return;

    const updateHeatmap = () => {
      // 1. Obtenemos las dimensiones REALES actuales del contenedor
      const container = catalogContainerRef.current;
      const width = container.scrollWidth || container.clientWidth;
      const height = container.scrollHeight || container.clientHeight;

      if (!width || !height) return;

      // --- CORRECCIÓN CLAVE: Forzar dimensiones del canvas ---
      // Buscamos el canvas generado por heatmap.js y forzamos su tamaño
      // para que coincida pixel por pixel con el contenedor.
      const canvas = heatmapContainerRef.current?.querySelector('canvas');
      if (canvas) {
        // Si el tamaño interno del canvas no coincide con el contenedor, lo actualizamos
        if (canvas.width !== width || canvas.height !== height) {
           canvas.width = width;
           canvas.height = height;
           canvas.style.width = width + 'px';
           canvas.style.height = height + 'px';
           // Importante: al cambiar dimensiones, heatmap.js a veces necesita reiniciarse
           // pero intentaremos solo actualizar los datos primero.
           heatmapInstance.configure({ width: width, height: height });
        }
      }
      // -------------------------------------------------------

      const rawPoints = interactions.map((click) => {
        // Parseamos a float por seguridad
        const xPct = parseFloat(click.x_pct);
        const yPct = parseFloat(click.y_pct);
        
        // Calculamos posición basada en el ancho/alto ACTUALIZADO
        const x = Math.floor((xPct / 100) * width);
        const y = Math.floor((yPct / 100) * height);
        
        return {
          x: x,
          y: y,
          value: 1
        };
      });

      // (El resto de tu lógica de clustering se mantiene igual)
      const clusterRadius = 30; 
      const clusteredPoints = [];

      rawPoints.forEach((p) => {
        if (Number.isNaN(p.x) || Number.isNaN(p.y)) return;
        const existingClusterIdx = clusteredPoints.findIndex(c => {
          const dx = c.x - p.x;
          const dy = c.y - p.y;
          return Math.sqrt(dx * dx + dy * dy) <= clusterRadius;
        });

        if (existingClusterIdx >= 0) {
          clusteredPoints[existingClusterIdx].value += p.value;
        } else {
          clusteredPoints.push({ ...p });
        }
      });

      if (clusteredPoints.length === 0) {
        heatmapInstance.setData({ max: 0, data: [] });
        return;
      }

      const maxValue = Math.max(...clusteredPoints.map(p => p.value));

      heatmapInstance.setData({
        max: maxValue,
        min: 0,
        data: clusteredPoints
      });
    };

    // Ejecutamos inmediatamente y luego con un pequeño delay para asegurar carga de imágenes
    updateHeatmap();
    const timer = setTimeout(updateHeatmap, 500); // Subimos un poco el tiempo a 500ms
    
    return () => clearTimeout(timer);
  }, [interactions, heatmapInstance, activeTab]);
// ============================================================
// 🔥 EFECTO UNIFICADO PARA REPORTES (CORREGIDO)
// ============================================================
useEffect(() => {
  // 1. Validaciones de seguridad básicas
  if (activeTab !== 'reports' || reportType !== 'heatmap' || !selectedUser) {
    return;
  }

  // 2. Definir función de renderizado para poder llamarla con retraso
  // ... dentro del useEffect de reportes ...

const drawReportHeatmap = () => {
    const parent = reportCatalogContainerRef.current;
    const container = document.getElementById('heatmap-container-final');

    if (!parent || !container) return;

    // 1. Dimensiones
    const width = parent.scrollWidth || parent.offsetWidth;
    const height = parent.scrollHeight || parent.offsetHeight;

    if (width === 0 || height === 0) return;

    // 2. Ajustar contenedor
    container.style.width = '100%';
    container.style.height = '100%';
    container.innerHTML = ""; 

    // 3. Instancia (Ya con tus estilos igualados)
    const instance = h337.create({
      container: container,
      radius: 70,       // IGUAL AL DASHBOARD
      maxOpacity: 0.6,  // IGUAL AL DASHBOARD
      minOpacity: 0,
      blur: 0.45,       // IGUAL AL DASHBOARD
      backgroundColor: 'rgba(0,0,0,0)',
      gradient: {
          '.15': '#0024FF',
          '.35': '#00A4FF',
          '.55': '#00FFC8',
          '.70': '#F5FF4D',
          '.82': '#7CFF7C',
          '.90': '#FF8A5C',
          '.97': '#FF0000'
      }
    });

    // 4. Forzar estilos del canvas (Tu fix anterior)
    const canvas = container.querySelector('canvas');
    if (canvas) {
        canvas.style.width = '100%';
        canvas.style.height = '100%';
        canvas.width = width;  // Le decimos: "Tu resolución interna es EXACTAMENTE el ancho del contenedor"
        canvas.height = height;
        canvas.style.position = 'absolute';
        canvas.style.top = '0';
        canvas.style.left = '0';
        canvas.width = width;
        canvas.height = height;
    }

    // ============================================================
    // 🔥 AQUÍ ESTABA LA DIFERENCIA: AHORA USAMOS CLUSTERING 🔥
    // ============================================================
    
    // A. Mapear puntos a coordenadas reales
    const rawPoints = interactions.map((click) => {
        const x = Math.floor((Number(click.x_pct) / 100) * width);
        const y = Math.floor((Number(click.y_pct) / 100) * height);
        return { x, y, value: 1 };
    }).filter((p) => !isNaN(p.x) && !isNaN(p.y));

    // B. Lógica de Agrupación (Clustering) - IDÉNTICA AL DASHBOARD
    const clusterRadius = 30; 
    const clusteredPoints = [];

    rawPoints.forEach((p) => {
        // Buscar si ya existe un punto cercano en el array agrupado
        const existingClusterIdx = clusteredPoints.findIndex(c => {
            const dx = c.x - p.x;
            const dy = c.y - p.y;
            return Math.sqrt(dx * dx + dy * dy) <= clusterRadius;
        });

        if (existingClusterIdx >= 0) {
            // Si existe, sumamos valor (hacemos la mancha más "caliente")
            clusteredPoints[existingClusterIdx].value += p.value;
        } else {
            // Si no, creamos un nuevo punto
            clusteredPoints.push({ ...p });
        }
    });

    // C. Si no hay datos, limpiamos
    if (clusteredPoints.length === 0) {
        instance.setData({ max: 0, data: [] });
        return;
    }

    // D. Calcular el Máximo Dinámico (Para que el rojo sea consistente)
    const maxValue = Math.max(...clusteredPoints.map(p => p.value));

    // E. Pintar los datos agrupados
    instance.setData({
        max: maxValue, // Usamos el máximo real calculado, no un número fijo
        min: 0,
        data: clusteredPoints
    });
    
    console.log(`📊 Reporte generado con Clustering: ${width}x${height}`);
};
  // 8. Ejecutar con Delay
  // Damos 300ms para asegurar que el cambio de pestaña terminó y las imágenes ocuparon su espacio
  const timer = setTimeout(drawReportHeatmap, 300);

  return () => clearTimeout(timer);

}, [activeTab, reportType, selectedUser, selectedReportScenario, interactions.length]);

const fetchUserHeatmap = async (userId) => {
  try {
    const ts = new Date().getTime();
    
    // --- CÓDIGO CORREGIDO ---
    // Eliminamos el segundo argumento con los headers
    const res = await fetch(`${API_URL}/api/heatmap/user?userId=${userId}&scenario=${selectedReportScenario}&t=${ts}`);
    // ------------------------

    const data = await res.json();
    if (data.ok) {
      setInteractions(data.points || []); 
    }
  } catch (e) {
    console.error('❌ Error fetching user heatmap:', e);
  }
};
  // ---------------------------------------------
  // 3. LÓGICA DE PRODUCTOS / ESCENARIOS
  // ---------------------------------------------
  const categorizedCocktails = useMemo(() => {
    if (!dummyPreferences || allCocktails.length === 0) {
      return { favorito: null, gusta: [], relleno: [], mismaCategoria: [] };
    }
    const favorito = allCocktails.find(c => c.id === dummyPreferences.cocktail_favorito_id) || allCocktails[0];
    const relleno = allCocktails.filter(c => c.id !== favorito?.id);
    return { favorito, gusta: [], relleno, mismaCategoria: [] };
  }, [allCocktails, dummyPreferences]);

  const getScenarioProducts = useCallback(() => {
     const { favorito, relleno } = categorizedCocktails;
     if (!favorito) return Array(6).fill(null);
     let grid = Array(6).fill(null);
     grid[0] = favorito;
     for (let i = 1; i < 6; i++) {
       grid[i] = relleno[(i - 1) % relleno.length];
     }
     return grid;
  }, [categorizedCocktails]);

  const currentProducts = getScenarioProducts();

  // ---------------------------------------------
  // 4. RENDERIZADO
  // ---------------------------------------------

  // --- VISTA: EDITAR CURSOS ---
  if (activeTab === 'courses') {
    return (
      <div className={styles.pageContainer} style={{ background: '#f5f5f5', minHeight: '100vh' }}>
        {/* Header Específico para Edición */}
        <header className={styles.header} style={{ background: '#333', color: '#fff' }}>
          <div className={styles.logoContainer}>
            <h2>Gestión de Cursos</h2>
          </div>
          <div style={{ display: 'flex', gap: '15px' }}>
            <button 
              className={styles.scenarioButton} 
              onClick={() => setActiveTab('dashboard')}
              style={{ background: '#666', border: 'none', color: 'white' }}
            >
              ⬅ Regresar
            </button>
            <button 
              className={styles.scenarioButton} 
              onClick={handleSaveCourses}
              disabled={isLoadingCourses}
              style={{ background: '#4CAF50', border: 'none', color: 'white' }}
            >
              {isLoadingCourses ? 'Guardando...' : '💾 Guardar Cambios'}
            </button>
          </div>
        </header>

        {/* Body: Lista de Cursos */}
        <main style={{ maxWidth: '1000px', margin: '40px auto', padding: '0 20px' }}>
            <div style={{ display: 'grid', gap: '20px' }}>
             {[...courses]
              .sort((a, b) => a.id - b.id) // Orden ascendente (1, 2, 3...)
              .map(course => (
                <div key={course.id} style={{
                  background: 'white',
                  padding: '20px',
                  borderRadius: '10px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <h3 style={{ margin: '0 0 5px 0', color: '#333' }}>{course.name}</h3>
                     <span style={{ 
                      background: '#eee', 
                      padding: '2px 8px', 
                      borderRadius: '4px', 
                      fontSize: '0.9rem',
                      color: '#666'
                    }}>
                      Grupo: {course.id}
                    </span>
                    <span style={{ 
                      background: '#eee', 
                      padding: '2px 8px', 
                      borderRadius: '4px', 
                      fontSize: '0.9rem',
                      color: '#666'
                    }}>
                      NRC: {course.nrc}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px' }}>
                    <label style={{ fontSize: '0.85rem', color: '#666', fontWeight: 'bold' }}>
                      Escenario Habilitado:
                    </label>
                    <select 
                      value={course.activeScenario}
                      onChange={(e) => handleCourseScenarioChange(course.id, e.target.value)}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '6px',
                        border: '1px solid #ddd',
                        fontSize: '1rem',
                        minWidth: '150px',
                        cursor: 'pointer',
                        color: '#333'
                      }}
                    >
                      {[1, 2, 3, 4, 5, 6].map(num => (
                        <option key={num} value={num}>Escenario {num}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}

              {courses.length === 0 && (
                <p style={{ textAlign: 'center', color: '#888' }}>Cargando cursos...</p>
              )}
            </div>
            
            <div style={{ marginTop: '30px', padding: '15px', background: '#e3f2fd', borderRadius: '8px', color: '#0d47a1', fontSize: '0.9rem' }}>
              ℹ️ <strong>Nota:</strong> Al guardar, los estudiantes de este NRC solo podrán acceder al escenario seleccionado aquí. Asegúrate de que la lógica en la vista del estudiante (`StudentPage`) valide este campo.
            </div>
        </main>
      </div>
    );
  }
// --- VISTA: REPORTES ---
if (activeTab === 'reports') {
  return (
    <div className={styles.pageContainer} style={{ background: '#f5f5f5', minHeight: '100vh' }}>
      
      {/* 🔥 AGREGA ESTO AQUÍ TAMBIÉN PARA QUE EL CANVAS SE VEA EN REPORTES 🔥 */}
      {/* 🔥 ESTILOS CORREGIDOS 🔥 */}
<style jsx global>{`
  .heatmap-canvas canvas {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    height: 100% !important;
    pointer-events: none !important;
    z-index: 9999 !important;
  }
  
  /* ESTILOS ESPECÍFICOS PARA EL REPORTE */
  #heatmap-container-final {
    pointer-events: none; /* Asegura que los clicks pasen a través del contenedor div */
  }

  /* Forzamos al canvas DENTRO del reporte a ser absoluto y estar encima */
  #heatmap-container-final canvas {
    position: absolute !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    height: 100% !important;
    background-color: transparent !important;
    pointer-events: none !important;
    z-index: 9999 !important; /* Capa superior */
  }
`}</style>
  <header className={styles.header} style={{ background: '#2b3e5dff', color: '#fff' }}>
        <div className={styles.logoContainer}>
          <h2>Reportes por Usuario</h2>
        </div>
        <div style={{ display: 'flex', gap: '15px' }}>
          <button 
            className={styles.scenarioButton} 
            onClick={() => setActiveTab('dashboard')}
            style={{ background: '#666', border: 'none', color: 'white' }}
          >
            ⬅ Regresar
          </button>
        </div>
      </header>

      <main style={{ maxWidth: '1400px', margin: '40px auto', padding: '0 20px' }}>
        {/* Panel de Filtros */}
        <div style={{
          background: 'white',
          padding: '25px',
          borderRadius: '10px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          marginBottom: '30px'
        }}>
          <h3 style={{ marginTop: 0, color: '#333' }}>Filtros de Búsqueda</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            {/* Selector de NRC */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>
                NRC del Curso:
              </label>
              <select
                value={selectedNRC}
                onChange={(e) => handleNRCChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '1rem',
                  color: '#333'
                }}
              >
                <option value="">-- Seleccionar NRC --</option>
                {reportNRCs.map(course => (
                  <option key={course.nrc} value={course.nrc}>
                    {course.nrc} - {course.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Selector de Usuario */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>
                Usuario:
              </label>
              <select
                value={selectedUser}
                onChange={(e) => handleUserChange(e.target.value)}
                disabled={!selectedNRC}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '1rem',
                  color: '#333',
                  opacity: selectedNRC ? 1 : 0.5
                }}
              >
                <option value="">-- Seleccionar Usuario --</option>
                {nrcUsers.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            {/* Selector de Escenario */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>
                Escenario:
              </label>
              <select
                value={selectedReportScenario}
                onChange={(e) => handleReportScenarioChange(parseInt(e.target.value))}
                disabled={!selectedUser}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '1rem',
                  color: '#333',
                  opacity: selectedUser ? 1 : 0.5
                }}
              >
                {[1, 2, 3, 4, 5, 6].map(num => (
                  <option key={num} value={num}>Escenario {num}</option>
                ))}
              </select>
            </div>

            {/* Selector de Tipo de Reporte */}
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', color: '#666' }}>
                Tipo de Reporte:
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                disabled={!selectedUser}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  fontSize: '1rem',
                  color: '#333',
                  opacity: selectedUser ? 1 : 0.5
                }}
              >
                <option value="heatmap">Mapa de Calor</option>
                <option value="purchases">🛒 Compras</option>
              </select>
            </div>
          </div>
        </div>

        {/* Área de Visualización de Reportes */}
        {!selectedUser ? (
          <div style={{
            background: 'white',
            padding: '60px',
            borderRadius: '10px',
            textAlign: 'center',
            color: '#999'
          }}>
            <div style={{ fontSize: '3rem', marginBottom: '20px' }}>📋</div>
            <p style={{ fontSize: '1.1rem' }}>Selecciona un NRC y un usuario para ver los reportes</p>
          </div>
        ) : (
          <>
            {/* REPORTE DE MAPA DE CALOR */}
{reportType === 'heatmap' && (
  <div style={{
    background: 'white',
    padding: '25px',
    borderRadius: '10px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
  }}>
    <h3 style={{ marginTop: 0, color: '#333', marginBottom: '10px' }}>
      Mapa de Calor - Escenario {selectedReportScenario}
    </h3>
    
    <div style={{ 
      padding: '10px', 
      background: '#f0f7ff', 
      borderRadius: '6px', 
      marginBottom: '20px',
      fontSize: '0.9rem',
      color: '#0d47a1'
    }}>
      <strong>Usuario:</strong> {nrcUsers.find(u => u.id === parseInt(selectedUser))?.name || 'Cargando...'} | 
      <strong> Interacciones:</strong> {interactions.length}
    </div>
    
    {/* Contenedor Principal */}
    {/* Contenedor Principal con CSS GRID para superposición perfecta */}
<div 
  ref={reportCatalogContainerRef}
  style={{ 
    display: 'grid',              // <--- USAMOS GRID
    gridTemplateAreas: '"stack"', // <--- Definimos un área llamada "stack"
    width: '100%',
    minHeight: '600px', 
    border: '2px solid #ddd',
    borderRadius: '8px',
    overflow: 'hidden',
    background: '#fafafa',
    isolation: 'isolate' 
  }}
>
  {/* Capa 1: Catálogo (Fondo) */}
  <div style={{ 
      gridArea: 'stack', // <--- Ocupa el área stack
      zIndex: 1, 
      width: '100%' 
  }}>
    <ScenarioViewer 
      scenarioId={selectedReportScenario}
      customProducts={currentProducts}
      onProductClick={() => {}} 
      onAddToCart={() => {}} 
    />
  </div>

  {/* Capa 2: Heatmap (Frente) */}
  <div 
    id="heatmap-container-final"
    style={{
      gridArea: 'stack', // <--- Ocupa LA MISMA área stack (se superpone)
      zIndex: 9999,
      width: '100%',
      height: '100%',     // Forzamos altura completa
      pointerEvents: 'none',
      position: 'relative' // Necesario para que heatmap.js no se queje
    }}
  />

  {/* Mensaje si no hay datos */}
  {interactions.length === 0 && (
    <div style={{
      gridArea: 'stack', // <--- También en el stack
      placeSelf: 'center', // Centrado automáticamente
      textAlign: 'center',
      color: '#666',
      zIndex: 10000,
      background: 'rgba(255,255,255,0.95)',
      padding: '30px',
      borderRadius: '12px',
      pointerEvents: 'none'
    }}>
      <div style={{ fontSize: '3rem', marginBottom: '10px' }}>📊</div>
      <p>No hay interacciones registradas</p>
    </div>
  )}
</div>

    {/* Debug Info (Opcional - Eliminar en producción) */}
    {process.env.NODE_ENV === 'development' && (
      <div style={{ 
        marginTop: '15px', 
        padding: '10px', 
        background: '#f9f9f9', 
        borderRadius: '6px',
        fontSize: '0.85rem',
        fontFamily: 'monospace',
        color: '#333'
      }}>
         
        Interacciones: {interactions.length} | 
        Contenedor: {reportCatalogContainerRef.current ? '✅' : '❌'}
      </div>
    )}
  </div>
)}
            {/* REPORTE DE COMPRAS */}
            {reportType === 'purchases' && (
              <div style={{
                background: 'white',
                padding: '25px',
                borderRadius: '10px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{ marginTop: 0, color: '#333', marginBottom: '20px' }}>
                  🛒 Reporte de Compras - Escenario {selectedReportScenario}
                </h3>

                {isLoadingReport ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                    Cargando datos de compras...
                  </div>
                ) : purchaseData.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                    No se encontraron compras para este usuario en el escenario seleccionado
                  </div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ 
                      width: '100%', 
                      borderCollapse: 'collapse',
                      fontSize: '0.95rem'
                    }}>
                      <thead>
                        <tr style={{ background: '#f5f5f5', borderBottom: '2px solid #ddd', color: '#333' }}>
                          <th style={{ padding: '12px', textAlign: 'left' }}>Fecha</th>
                          <th style={{ padding: '12px', textAlign: 'left' }}>Producto</th>
                          <th style={{ padding: '12px', textAlign: 'center' }}>Cantidad</th>
                          <th style={{ padding: '12px', textAlign: 'right' }}>Precio Unit.</th>
                          <th style={{ padding: '12px', textAlign: 'right' }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {purchaseData.map((purchase, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #eee', color: '#555' }}>
                            <td style={{ padding: '12px' }}>
                              {new Date(purchase.fecha).toLocaleDateString('es-EC', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </td>
                            <td style={{ padding: '12px' }}>{purchase.producto_nombre}</td>
                            <td style={{ padding: '12px', textAlign: 'center' }}>{purchase.cantidad}</td>
                            <td style={{ padding: '12px', textAlign: 'right' }}>
                              ${parseFloat(purchase.precio_unitario).toFixed(2)}
                            </td>
                            <td style={{ padding: '12px', textAlign: 'right', fontWeight: 'bold' }}>
                              ${parseFloat(purchase.total).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#f9f9f9', fontWeight: 'bold' }}>
                          <td colSpan="4" style={{ padding: '12px', textAlign: 'right', color: '#333' }}>
                            TOTAL:
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right', color: '#4CAF50' }}>
                            ${purchaseData.reduce((sum, p) => sum + parseFloat(p.total), 0).toFixed(2)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
  // --- VISTA: DASHBOARD (HEATMAP) ---
  return (
    <ProtectedRoute>
    <div className={styles.pageContainer}>
      <style jsx global>{`
        .heatmap-canvas {
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          width: 100% !important;
          height: 100% !important;
          pointer-events: none !important;
          z-index: 9999 !important;
        }
        .heatmap-canvas canvas {
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          width: 100% !important;
          height: 100% !important;
          background-color: transparent !important;
          pointer-events: none !important;
        }
      `}</style>

      <header 
        className={styles.header} 
        style={{ 
          // 🔥 AJUSTE MEDIO: 60px es un estándar cómodo (ni muy fino, ni muy grueso)
          height: '80px', 
          minHeight: 'unset', 
          padding: '0 20px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          background: '#2b3e5d',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}
      >
        <div className={styles.logoContainer} style={{ margin: 0, padding: 0 }}>
          {/* Título un poco más presente */}
          <h2 style={{ fontSize: '1.6rem', margin: 0, color: 'white', whiteSpace: 'nowrap' }}>
            Admin Dashboard - Escenario {currentScenario}
          </h2>
        </div>
        
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', height: '100%' }}>
          {/* Botón Editar Cursos */}
          <button 
             className={styles.scenarioButton}
             onClick={() => setActiveTab('courses')}
             style={{ 
               background: '#2196F3', 
               color: 'white', 
               marginRight: '5px',
               // Tamaño medio
               padding: '6px 14px',
               fontSize: '0.85rem',
               height: '36px',          // Subimos de 28px a 36px
               borderRadius: '6px',
               display: 'flex', alignItems: 'center', gap: '6px',
               border: 'none', cursor: 'pointer'
             }}
          >
             ⚙️ Editar Cursos
          </button>

          {/* Botón Reportes */}
          <button 
            className={styles.scenarioButton}
            onClick={() => setActiveTab('reports')}
            style={{ 
              background: '#FF9800', 
              color: 'white', 
              marginRight: '15px',
              // Tamaño medio
              padding: '6px 14px',
              fontSize: '0.85rem',
              height: '36px',
              borderRadius: '6px',
              display: 'flex', alignItems: 'center', gap: '6px',
              border: 'none', cursor: 'pointer'
            }}
          >
            📊 Reportes
          </button>

          {/* Grupo de Escenarios */}
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.1)', padding: '3px', borderRadius: '6px' }}>
            {[1,2,3,4,5,6].map(num => (
              <button 
                key={num} 
                onClick={() => setCurrentScenario(num)}
                className={`${styles.scenarioButton} ${currentScenario === num ? styles.scenarioButtonActive : ''}`}
                style={{
                  width: '32px',        // Un poco más anchos y cómodos
                  height: '32px',
                  margin: '0 2px',
                  padding: 0,
                  fontSize: '0.9rem',
                  display: 'flex', justifyContent: 'center', alignItems: 'center',
                  minWidth: 'unset',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  background: currentScenario === num ? 'white' : 'transparent',
                  color: currentScenario === num ? '#2b3e5d' : 'rgba(255,255,255,0.7)',
                  fontWeight: currentScenario === num ? 'bold' : 'normal'
                }}
              >
                {num}
              </button>
            ))}
          </div>

          {/* Separador */}
          <div style={{ height: '25px', width: '1px', background: 'rgba(255,255,255,0.2)', margin: '0 5px' }}></div>

          {/* Botón Logout */}
          <button 
            className={`${styles.iconButton} ${styles.logoutBtn}`} 
            onClick={handleLogout} 
            title="Cerrar Sesión"
            style={{ 
              padding: '0 10px', 
              height: '36px', 
              display: 'flex', alignItems: 'center',
              background: 'transparent', border: 'none', cursor: 'pointer'
            }}
          >
            <span style={{ fontSize: '1.2rem' }}>🚪</span>
          </button>
        </div>
      </header>
      {/* Barra de estado */}
      <div style={{ 
        width: '100%', 
        maxWidth: '1400px',
        margin: '10px auto',
        padding: '8px 20px',
        background: '#fcf6f6', 
        border: '1px solid #eaeaea',
        color: '#333',
        borderRadius: '50px',
        fontSize: '13px',
        fontFamily: 'monospace',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
      }}>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                height: '10px',
                width: '10px',
                borderRadius: '50%',
                background: heatmapInstance ? '#4caf50' : '#f44336',
                display: 'block'
              }}
            ></span>
            <strong>Heatmap Status</strong>
          </div>
          <div>Escenario: <strong>{currentScenario}</strong></div>
          <div>Interacciones: <strong>{interactions.length}</strong></div>
        </div>

        <div style={{ display: 'flex', gap: '20px', alignItems: 'center', opacity: 0.8 }}>
          {/* ... (resto del código de barra de estado igual) ... */}
           <div style={{ borderLeft: '1px solid #ccc', paddingLeft: '15px' }}>
            Actualizado: {lastUpdate || '--:--:--'}
          </div>
        </div>
      </div>

      <main className={styles.mainContent} style={{ padding: '1rem 2rem'}}>
        <div 
          ref={catalogContainerRef}
          style={{ 
            position: 'relative', 
            width: '100%', 
            maxWidth: '1000px', 
            margin: '0 auto',
            // Usar 'fit-content' ayuda a que el alto sea exactamente el de las imágenes
            height: 'fit-content', 
            minHeight: 'auto', // Asegúrate de quitar cualquier min-height fijo
            isolation: 'isolate'
          }}
        >
          {/* Capa 1: catálogo */}
          <div style={{ position: 'relative', zIndex: 1, width: '100%' }}>
            <ScenarioViewer 
              scenarioId={currentScenario}
              customProducts={currentProducts}
              onProductClick={() => {}} 
              onAddToCart={() => {}} 
            />
          </div>

          {/* Capa 2: heatmap */}
          <div 
            ref={heatmapContainerRef} 
            className="heatmap-canvas"
          />
        </div>
      </main>
    </div>
    </ProtectedRoute>
  );
}