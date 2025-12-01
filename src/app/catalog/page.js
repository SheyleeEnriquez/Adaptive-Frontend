'use client';
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import ScenarioViewer from '../components/ScenarioViewer';
import styles from './catalog.module.css';
import ProtectedRoute from '../components/ProtectedRoute';
const API_URL = process.env.NEXT_PUBLIC_API_URL;

const POS = { 1: 0, 2: 1, 3: 4, 4: 3, 5: 5, 6: 2 };

export default function CatalogPage() {
  const router = useRouter();
  const [currentScenario, setCurrentScenario] = useState(1);
  const [loading, setLoading] = useState(true);
  const [allCocktails, setAllCocktails] = useState([]);
  const [userPreferences, setUserPreferences] = useState(null);
  const [carts, setCarts] = useState({});

  // ✅ NUEVO: Estado para guardar el escenario obligatorio del estudiante
  const [enrolledScenario, setEnrolledScenario] = useState(null);

  // ✅ Listener para mensajes de la ventana del carrito
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      
      if (event.data.type === 'CLEAR_CART' && event.data.scenario) {
        const scenario = event.data.scenario;
        console.log(`✅ Limpiando carrito del Escenario ${scenario}`);
        
        setCarts(prev => {
          const newCarts = { ...prev };
          delete newCarts[scenario]; 
          return newCarts;
        });
      }
    };

    window.addEventListener('message', handleMessage);
    
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const idUsuario = Number(localStorage.getItem("userId"));
        if (!idUsuario) {
            router.push('/'); 
            return;
        }

        // ✅ MODIFICADO: Agregamos la petición del escenario asignado
        const [cocktailsRes, prefsRes, scenarioRes] = await Promise.all([
          fetch(`${API_URL}/api/cocktails`),
          fetch(`${API_URL}/api/preferences/${idUsuario}`),
          fetch(`${API_URL}/api/users/${idUsuario}/enrolled-scenario`) // <-- Nueva petición
        ]);

        const cocktailsData = await cocktailsRes.json();
        const prefsData = await prefsRes.json();
        const scenarioData = await scenarioRes.json(); // <-- Datos del escenario

        if (cocktailsData.ok) setAllCocktails(cocktailsData.cocktails);
        if (prefsData.ok && prefsData.preferences) setUserPreferences(prefsData.preferences);

        // ✅ NUEVO: Lógica de restricción de escenario
        if (scenarioData.ok) {
           const assigned = scenarioData.activeScenario;
           console.log("🔒 Escenario asignado al estudiante:", assigned);
           setEnrolledScenario(assigned);
           setCurrentScenario(assigned); // Forzamos la vista al escenario asignado
        }

      } catch (error) {
        console.error("❌ Error cargando datos:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [router]);

  const categorizedCocktails = useMemo(() => {
    if (!userPreferences || allCocktails.length === 0) {
      return { favorito: null, gusta: [], relleno: [], mismaCategoria: [] };
    }

    const { 
      cocktail_favorito_id, 
      otros_cocktails_ids = [], 
      gusto_acidos_o_cremosos
    } = userPreferences;

    const favorito = allCocktails.find((c) => Number(c.id) === Number(cocktail_favorito_id));

    let gustaFinal = allCocktails.filter((c) => 
      otros_cocktails_ids.map(Number).includes(Number(c.id))
    );

    if (gustaFinal.length < 3) {
      const candidatosEstrictos = allCocktails.filter((c) => {
        if (Number(c.id) === Number(cocktail_favorito_id)) return false;
      
        if (otros_cocktails_ids.map(Number).includes(Number(c.id))) return false;

        return c.tipo_sabor === gusto_acidos_o_cremosos;
      });

      for (const candidato of candidatosEstrictos) {
        if (gustaFinal.length >= 3) break; 
        gustaFinal.push(candidato);
      }
    }
    const idsExcluidos = [
      Number(cocktail_favorito_id), 
      ...gustaFinal.map(c => Number(c.id))
    ];

    const relleno = allCocktails.filter((c) => !idsExcluidos.includes(Number(c.id)));

    return { favorito, gusta: gustaFinal, relleno };
  }, [allCocktails, userPreferences]);

  const safeGet = (arr, i) => (arr.length > 0 ? arr[i % arr.length] : null);

  const getScenarioProducts = useCallback(() => {
    const { favorito, gusta, relleno } = categorizedCocktails;
    if (!userPreferences || !favorito) return Array(6).fill(null);

    const grid = Array(6).fill(null);
    const getG = (i) => safeGet(gusta, i) || safeGet(relleno, i);
    const getR = (i) => safeGet(relleno, i) || safeGet(gusta, i);

    switch (currentScenario) {
      case 1:
        grid[POS[1]] = favorito; grid[POS[2]] = getG(0); grid[POS[3]] = getG(1);
        grid[POS[4]] = getG(2); grid[POS[5]] = getR(0); grid[POS[6]] = getR(1);
        break;
      case 2:
        grid[POS[6]] = favorito; grid[POS[1]] = getR(0); grid[POS[2]] = getR(1);
        grid[POS[3]] = getR(2); grid[POS[4]] = getG(0); grid[POS[5]] = getG(1);
        break;
      case 3:
        grid[POS[1]] = getG(0); grid[POS[3]] = favorito; grid[POS[2]] = getR(0);
        grid[POS[4]] = getR(1); grid[POS[5]] = getG(1); grid[POS[6]] = getG(2);
        break;
      case 4:
        grid[POS[1]] = getG(0); grid[POS[2]] = favorito; grid[POS[6]] = getG(1);
        grid[POS[4]] = getR(0); grid[POS[3]] = getR(1); grid[POS[5]] = getR(2);
        break;
      case 5:
        grid[POS[1]] = getR(0); grid[POS[2]] = getR(1); grid[POS[4]] = favorito;
        grid[POS[3]] = getG(0); grid[POS[5]] = getG(1); grid[POS[6]] = getG(2);
        break;
      case 6:
        grid[POS[5]] = favorito;
        const pool = [...gusta, ...relleno].filter((x) => x.id !== favorito.id);
        const safePool = pool.length > 0 ? pool : [favorito];
        let i = 0;
        for (let pos of [1, 2, 3, 4, 6]) {
          grid[POS[pos]] = safePool[i % safePool.length];
          i++;
        }
        break;
    }
    return grid;
  }, [currentScenario, categorizedCocktails, userPreferences]);

  // ✅ MODIFICADO: Evitar cambios si el botón está deshabilitado (seguridad extra)
  const handleScenarioChange = (scenarioId) => {
    if (enrolledScenario && scenarioId !== enrolledScenario) return;
    setCurrentScenario(scenarioId);
  };

  const handleLogout = (e) => {
    e.stopPropagation();
    localStorage.removeItem("userId");
    router.push('/'); 
  };

  const handleOpenCart = (e) => {
    e.stopPropagation();
    const currentItems = carts[currentScenario] || [];
    
    if (currentItems.length === 0) {
      alert("El carrito de este escenario está vacío.");
      return;
    }

    localStorage.setItem('tempCartData', JSON.stringify(currentItems));
    localStorage.setItem('tempCartScenario', currentScenario.toString());
    window.open('/cart', '_blank');
  };

  const handleAddToCart = (e, product) => {
    e.stopPropagation();
    if (!product) return;

    setCarts(prev => {
      const scenarioItems = prev[currentScenario] || [];
      return {
        ...prev,
        [currentScenario]: [...scenarioItems, product]
      };
    });
    
    alert(`¡${product.nombre} agregado al carrito del Escenario ${currentScenario}!`);
  };

  const currentScenarioCartCount = (carts[currentScenario] || []).length;
  
  const handleProductClick = useCallback(async (clickData) => {
    try {
      let x = clickData.x;
      let y = clickData.y;

      if (typeof x !== "number" || typeof y !== "number") return;

      const payload = {
        x_pct: Number((x * 100).toFixed(4)),
        y_pct: Number((y * 100).toFixed(4)),
        productIndex: clickData.productIndex ?? null,
        productId: clickData.product?.id ?? null,
        type: clickData.type ?? "unknown",
        scenario: currentScenario,
        page: '/catalog',
        timestamp: new Date().toISOString(),
        user_id: Number(localStorage.getItem("userId")) || null
      };

      console.log('📤 Enviando interacción:', payload);

      const response = await fetch(`${API_URL}/api/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      });

      const result = await response.json();
      console.log('✅ Respuesta del servidor:', result);

    } catch (err) { 
      console.error("❌ Error enviando click:", err); 
    }
  }, [currentScenario]);

  if (loading) return <div className={styles.loading}>Cargando...</div>;

  const currentProducts = getScenarioProducts();

  return (
    <ProtectedRoute>
    <div className={styles.pageContainer}>
      <header className={styles.header}>
        <div className={styles.logoContainer}>
          <h2>Banana's Cocktails</h2>
        </div>
        
        <div className={styles.headerActions}>
          {userPreferences && (
            <div className={styles.userBadge}>
              <span className={styles.badgeLabel}>Perfil:</span>
              <span>{userPreferences.gusto_acidos_o_cremosos}</span>
            </div>
          )}

          <button className={styles.iconButton} onClick={handleOpenCart} title="Ver Carrito (Nueva Pestaña)">
            <span style={{fontSize: '1.2rem'}}>🛒</span>
            {currentScenarioCartCount > 0 && <span className={styles.cartCount}>{currentScenarioCartCount}</span>}
          </button>

          <button className={`${styles.iconButton} ${styles.logoutBtn}`} onClick={handleLogout} title="Cerrar Sesión">
            <span style={{fontSize: '1.2rem'}}>🚪</span>
          </button>
        </div>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.catalogContainer}>
          <div className={styles.navCard}>
            <div className={styles.scenarioButtons}>
              {[1, 2, 3, 4, 5, 6].map((num) => {
                // ✅ LOGICA DE DESHABILITADO
                // Si ya cargó el escenario asignado y el botón no coincide, se deshabilita.
                const isDisabled = enrolledScenario && enrolledScenario !== num;
                
                return (
                  <button
                    key={num}
                    onClick={() => handleScenarioChange(num)}
                    disabled={isDisabled} // Propiedad HTML para deshabilitar clicks
                    className={`
                        ${styles.scenarioButton} 
                        ${currentScenario === num ? styles.scenarioButtonActive : ''}
                    `}
                    // ✅ Estilos en línea para el estado deshabilitado (Opacity + Cursor)
                    style={isDisabled ? { 
                        opacity: 0.4, 
                        cursor: 'not-allowed', 
                        backgroundColor: '#ccc',
                        color: '#666'
                    } : {}}
                  >
                    Escenario {num} {isDisabled ? '🔒' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={styles.viewerCard}>
            <ScenarioViewer
              scenarioId={currentScenario}
              onProductClick={handleProductClick}
              onAddToCart={handleAddToCart} 
              customProducts={currentProducts}
            />
          </div>
        </div>
      </main>

      <footer className={styles.footer}>
        <p>&copy; {new Date().getFullYear()} Banana's Cocktails - Tesis.</p>
      </footer>
    </div>
    </ProtectedRoute>
  );
}