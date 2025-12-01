'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import styles from './form.module.css';
import ProtectedRoute from '../components/ProtectedRoute';

// Ingredientes sugeridos
const INGREDIENTS_BY_PROFILE = {
  ACIDO: ['Limón', 'Naranja', 'Maracuyá', 'Triple sec', 'Sal'],
  CREMOSO: ['Leche', 'Crema', 'Crema de coco', 'Helado', 'Chocolate', 'Café'],
  FRUTAL: ['Fresa', 'Piña', 'Mango', 'Granadina', 'Arándano', 'Sandía'],
};
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function PreferencesSurveyPage() {
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  
  const [dbCocktails, setDbCocktails] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);

  const [preferences, setPreferences] = useState({
    perfilPrincipal: '',
    ingredientes: [],
    precioMin: '',
    precioMax: '',
  });

  const [favoriteCocktailId, setFavoriteCocktailId] = useState('');
  const [otherCocktails, setOtherCocktails] = useState([]);

  useEffect(() => {
    let user = null;
    if (typeof window !== 'undefined') {
      const userData = window.localStorage.getItem('cocktail_user');
      if (userData) {
        user = JSON.parse(userData);
      }
    }
    
    if (user && user.id) {
      setCurrentUserId(user.id);
    } else {
      console.error("No se encontró usuario, redirigiendo a login...");
      router.push('/register');
    }
  }, [router]);

  useEffect(() => {
    const fetchCocktails = async () => {
      try {
        const res = await fetch(`${API_URL}/api/cocktails`);
        const data = await res.json();
        if (data.ok) {
          setDbCocktails(data.cocktails);
        } else {
          console.error("Error fetching cocktails:", data.error);
        }
      } catch (error) {
        console.error("Error de red:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCocktails();
  }, []);

  const handlePreferenceChange = (e) => {
    const { name, value } = e.target;
    setPreferences((prev) => ({ ...prev, [name]: value }));
    
    if (name === 'perfilPrincipal') {
      setPreferences((prev) => ({ ...prev, ingredientes: [] }));
      setFavoriteCocktailId('');
      setOtherCocktails([]);
    }
  };

  const handleIngredienteToggle = (value) => {
    setPreferences((prev) => {
      const exists = prev.ingredientes.includes(value);
      return {
        ...prev,
        ingredientes: exists
          ? prev.ingredientes.filter((i) => i !== value)
          : [...prev.ingredientes, value],
      };
    });
    setFavoriteCocktailId('');
    setOtherCocktails([]);
  };

  const filteredCocktails = useMemo(() => {
    if (!preferences.perfilPrincipal) return [];
    return dbCocktails.filter((c) => 
      c.tipo_sabor === preferences.perfilPrincipal
    );
  }, [preferences.perfilPrincipal, dbCocktails]);

  const handleOtherToggle = (id) => {
    const targetId = String(id);
    const favId = String(favoriteCocktailId);
    
    if (targetId === favId) return;

    setOtherCocktails((prev) => {
      const exists = prev.some(existingId => String(existingId) === targetId);
      
      if (exists) {
        return prev.filter((existingId) => String(existingId) !== targetId);
      }
      
      if (prev.length >= 3) return prev;
      
      return [...prev, Number(id)]; 
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    let baseLicor = null;
    if (favoriteCocktailId) {
      const fav = dbCocktails.find((c) => c.id === Number(favoriteCocktailId));
      if (fav) {
        baseLicor = fav.base_licor;
      }
    }

    if (!currentUserId) {
      alert("Error: No se ha identificado al usuario. Vuelva a iniciar sesión.");
      return;
    }

    const payload = {
      user_id: currentUserId,
      gusto_acidos_o_cremosos: preferences.perfilPrincipal, 
      gusto_categoria_extra: null,
      precio_minimo: preferences.precioMin ? Number(preferences.precioMin) : null,
      precio_maximo: preferences.precioMax ? Number(preferences.precioMax) : null,
      ingredientes_favoritos: preferences.ingredientes,
      base_licor_favorita: baseLicor,
      cocktail_favorito_id: favoriteCocktailId ? Number(favoriteCocktailId) : null,
      otros_cocktails_ids: otherCocktails.map(Number),
    };

    try {
      const res = await fetch(`${API_URL}/api/preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.ok) {
        alert('¡Gracias! Tus preferencias han sido guardadas.');
        router.push('/catalog');
      } else {
        alert('Error al guardar: ' + (data.error || 'Desconocido'));
      }
    } catch (err) {
      console.error(err);
      alert('Error de conexión con el servidor');
    }
  };

  const canGoNextFromStep1 =
    preferences.perfilPrincipal &&
    preferences.precioMin &&
    preferences.precioMax;

  const canFinishStep2 = favoriteCocktailId && otherCocktails.length > 0;

  const ingredientesDisponibles = useMemo(() => {
      return INGREDIENTS_BY_PROFILE[preferences.perfilPrincipal] || [];
  }, [preferences.perfilPrincipal]);

  if (isLoading || !currentUserId) {
    return (
      <div className={styles.pageContainer}>
        <header className={styles.header}>
          <div className={styles.logoContainer}>
            <h2>Banana's Cocktails</h2>
          </div>
        </header>
        <div className={styles.loading}>Cargando datos de usuario...</div>
      </div>
    );
  }

  return (
    <ProtectedRoute>
    <div className={styles.pageContainer}>
      <header className={styles.header}>
        <div className={styles.logoContainer}>
          <h2>Banana's Cocktails</h2>
        </div>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.surveyContainer}>
          {step === 0 && (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>
                ¡Personalicemos tu experiencia!
              </h2>
              <p className={styles.cardText}>
                Ayúdanos a descubrir qué sabores te gustan más
                para recomendarte los mejores cócteles de nuestro menú.
              </p>
              <button
                onClick={() => setStep(1)}
                className={styles.button}
              >
                Comenzar
              </button>
            </div>
          )}

          {step > 0 && (
            <form onSubmit={handleSubmit} className={styles.form}>
              
              {step === 1 && (
                <section className={`${styles.section} ${styles.fadeIn}`}>
                  <h2 className={styles.sectionTitle}>
                    1. Preferencias generales
                  </h2>

                  <div className={styles.question}>
                    <p className={styles.questionLabel}>
                      ¿Qué perfil de sabor prefieres?
                    </p>
                    <div className={styles.radioGroupRow}>
                      <label className={styles.radioLabel}>
                        <input
                          type="radio"
                          name="perfilPrincipal"
                          value="ACIDO"
                          checked={preferences.perfilPrincipal === 'ACIDO'}
                          onChange={handlePreferenceChange}
                        />
                        <span>Cítricos / Ácidos</span>
                      </label>
                      <label className={styles.radioLabel}>
                        <input
                          type="radio"
                          name="perfilPrincipal"
                          value="CREMOSO"
                          checked={preferences.perfilPrincipal === 'CREMOSO'}
                          onChange={handlePreferenceChange}
                        />
                        <span>Cremosos</span>
                      </label>
                      <label className={styles.radioLabel}>
                        <input
                          type="radio"
                          name="perfilPrincipal"
                          value="FRUTAL"
                          checked={preferences.perfilPrincipal === 'FRUTAL'}
                          onChange={handlePreferenceChange}
                        />
                        <span>Frutales / Dulces</span>
                      </label>
                    </div>
                  </div>

                  {preferences.perfilPrincipal && (
                    <div className={`${styles.question} ${styles.fadeIn}`}>
                      <p className={styles.questionLabel}>
                        Ingredientes favoritos (opcional):
                      </p>
                      <div className={styles.checkboxGrid}>
                        {ingredientesDisponibles.map((ing) => (
                          <label key={ing} className={styles.checkboxLabel}>
                            <input
                              type="checkbox"
                              checked={preferences.ingredientes.includes(ing)}
                              onChange={() => handleIngredienteToggle(ing)}
                            />
                            <span>{ing}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className={styles.inputGrid}>
                    <div className={styles.inputGroup}>
                      <label className={styles.inputLabel}>
                        Precio Mínimo ($)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        name="precioMin"
                        value={preferences.precioMin}
                        onChange={handlePreferenceChange}
                        className={styles.input}
                      />
                    </div>
                    <div className={styles.inputGroup}>
                      <label className={styles.inputLabel}>
                        Precio Máximo ($)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        name="precioMax"
                        value={preferences.precioMax}
                        onChange={handlePreferenceChange}
                        className={styles.input}
                      />
                    </div>
                  </div>
                </section>
              )}

              {step === 2 && (
                <section className={`${styles.section} ${styles.fadeIn}`}>
                  <h2 className={styles.sectionTitle}>
                    2. Tus cócteles favoritos
                  </h2>

                  {filteredCocktails.length === 0 ? (
                    <div className={styles.alert + ' ' + styles.alertWarning}>
                      No encontramos cócteles en la base de datos con sabor <strong>{preferences.perfilPrincipal}</strong>.
                      <br/> Intenta cambiar tu preferencia en el paso anterior o asegúrate de tener datos en la tabla 'cocktails'.
                    </div>
                  ) : (
                    <>
                      <div className={styles.question}>
                        <p className={styles.questionLabel}>
                          Elige tu <strong>favorito absoluto</strong>:
                        </p>
                        <div className={styles.cocktailGrid}>
                          {filteredCocktails.map((c) => (
                            <label
                              key={c.id}
                              className={`${styles.cocktailCard} ${
                                String(favoriteCocktailId) === String(c.id) ? styles.cocktailCardFavorite : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name="favoriteCocktail"
                                value={c.id}
                                checked={String(favoriteCocktailId) === String(c.id)}
                                onChange={(e) => {
                                  setFavoriteCocktailId(e.target.value);
                                  setOtherCocktails((prev) => prev.filter((id) => String(id) !== e.target.value));
                                }}
                              />
                              <div className={styles.cocktailInfo}>
                                <div className={styles.cocktailName}>{c.nombre}</div>
                                <div className={styles.cocktailDetails}>
                                  <span>Licor: {c.base_licor}</span>
                                  <span>•</span>
                                  <span>${Number(c.precio_referencial).toFixed(2)}</span>
                                </div>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>

                      {favoriteCocktailId && (
                        <div className={`${styles.question} ${styles.fadeIn}`}>
                          <p className={styles.questionLabel}>
                            Selecciona otros (máximo 3) que te gusten:
                          </p>
                          <div className={styles.cocktailGrid}>
                            {filteredCocktails
                              .filter((c) => String(c.id) !== String(favoriteCocktailId))
                              .map((c) => (
                                <label
                                  key={c.id}
                                  className={`${styles.cocktailCard} ${
                                    otherCocktails.some(id => String(id) === String(c.id)) ? styles.cocktailCardSelected : ''
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={otherCocktails.some(id => String(id) === String(c.id))}
                                    onChange={() => handleOtherToggle(c.id)}
                                  />
                                  <div className={styles.cocktailInfo}>
                                    <div className={styles.cocktailName}>{c.nombre}</div>
                                    <div className={styles.cocktailDetails}>
                                      {c.base_licor}
                                    </div>
                                  </div>
                                </label>
                              ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}

              <div className={styles.navigation}>
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  className={`${styles.buttonSecondary} ${step === 0 ? styles.invisible : ''}`}
                >
                  Atrás
                </button>

                {step === 1 && (
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    disabled={!canGoNextFromStep1}
                    className={styles.button}
                  >
                    Siguiente
                  </button>
                )}
                {step === 2 && (
                  <button
                    type="submit"
                    disabled={!canFinishStep2}
                    className={styles.button}
                  >
                    Finalizar
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </main>
      <footer className={styles.footer}>
        <p>
          &copy; {new Date().getFullYear()} Banana's Cocktails - Interfaces Adaptativas. Todos los derechos reservados.
        </p>
      </footer>
    </div>
    
    </ProtectedRoute>
  );
}
