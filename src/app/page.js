'use client';

import { useRouter } from 'next/navigation';
import styles from './home/home.module.css';
import Carousel from './components/Carousel.js'; 

export default function LoginPage() {
  const router = useRouter();

  const handleLogin = () => {
    router.push('/register');
  };

  return (
    <div className={styles.pageContainer}>
      
      <header className={styles.header}>
        <div className={styles.logoContainer}>
          <h2>Banana's Cocktails</h2> 
        </div>
        <button onClick={handleLogin} className={styles.button}>
          Iniciar Sesión
        </button>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.leftColumn}>
          <Carousel />
        </div>

        {/* Columna Derecha: Descripción */}
        <div className={styles.rightColumn}>
          <h1>Descubre tu Próximo Cóctel Favorito</h1>
          <p>
            Bienvenido a nuestra plataforma. Aquí no solo encontrarás recetas,
            sino que te ayudaremos a descubrir nuevos sabores basados en tus
            preferencias únicas.
          </p>
          <p>
            Nuestra misión es adaptar la experiencia de la mixología a tu paladar.
            ¡Comencemos este viaje de sabor juntos!
          </p>
        </div>
      </main>

      {/* 3. FOOTER */}
      <footer className={styles.footer}>
        <p>
          &copy; {new Date().getFullYear()} Banana's Cocktails - Interfaces Adaptativas. Todos los derechos reservados.
        </p>
      </footer>
    </div>
  );
}