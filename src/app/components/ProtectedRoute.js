'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    // 1. Verificar si hay usuario en localStorage
    const userId = localStorage.getItem('userId');
    
    // Opcional: Si tienes roles, podrías guardar el rol también y verificarlo aquí
    // const userRole = localStorage.getItem('userRole');

    if (!userId) {
      // 2. Si no hay usuario, mandar al Login
      router.push('/');
    } else {
      // 3. Si existe, autorizar la vista
      setIsAuthorized(true);
    }
  }, [router]);

  // Mientras verifica, mostramos un estado de carga o nada
  // Esto evita que se vea el dashboard por 1 segundo antes de redirigir
  if (!isAuthorized) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh', 
        color: '#666' 
      }}>
        Cargando autenticación...
      </div>
    );
  }

  // Si está autorizado, renderiza la página protegida
  return children;
}