'use client';
import React, { useEffect, useState } from 'react';
import styles from './cart.module.css';
import ProtectedRoute from '../components/ProtectedRoute';

export default function CartPage() {
  const [cartItems, setCartItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [currentScenario, setCurrentScenario] = useState(null);
  const API_URL = process.env.NEXT_PUBLIC_API_URL;

  // 1. Cargar y Agrupar ítems al iniciar
  useEffect(() => {
    const storedItems = localStorage.getItem('tempCartData');
    const scenario = localStorage.getItem('tempCartScenario');
    
    if (storedItems) {
      const parsedItems = JSON.parse(storedItems);
      
      // Agrupar por ID para manejar cantidades
      const groupedItems = parsedItems.reduce((acc, currentItem) => {
        const existingItem = acc.find(item => item.id === currentItem.id);
        if (existingItem) {
          existingItem.quantity += 1;
        } else {
          acc.push({ ...currentItem, quantity: 1 });
        }
        return acc;
      }, []);

      setCartItems(groupedItems);
      setCurrentScenario(scenario ? Number(scenario) : null);
    }
  }, []);

  // 2. Calcular total cada vez que cambia el carrito
  useEffect(() => {
    const newTotal = cartItems.reduce((acc, item) => {
      const price = parseFloat(item.precio_referencial) || 0;
      return acc + (price * item.quantity);
    }, 0);
    setTotal(newTotal);
  }, [cartItems]);

  // --- FUNCIONES DE CONTROL ---

  const updateQuantity = (id, delta) => {
    setCartItems(prevItems => {
      return prevItems.map(item => {
        if (item.id === id) {
          return { ...item, quantity: Math.max(1, item.quantity + delta) };
        }
        return item;
      });
    });
  };

  const removeItem = (id) => {
    setCartItems(prevItems => prevItems.filter(item => item.id !== id));
  };

  const clearCart = () => {
    if (confirm("¿Estás seguro de que deseas vaciar el carrito?")) {
      setCartItems([]);
      localStorage.removeItem('tempCartData');
      localStorage.removeItem('tempCartScenario');
    }
  };

  const handleConfirm = async () => {
    if (cartItems.length === 0) return;

    const userId = localStorage.getItem("userId");
    
    if (!userId) {
        alert("Error: No se identificó al usuario. Por favor inicie sesión nuevamente.");
        return;
    }

    // VALIDACIÓN DE SEGURIDAD (Opcional pero recomendada)
    if (!currentScenario) {
        alert("Error: No se ha identificado el escenario de venta. Intenta recargar la página.");
        return;
    }

    const payload = {
        userId: Number(userId),
        total: total,
        // 👇 AQUÍ ESTÁ EL CAMBIO IMPORTANTE:
        scenarioId: currentScenario, 
        items: cartItems.map(item => ({
            id: item.id,
            nombre: item.nombre,
            precio: item.precio_referencial,
            cantidad: item.quantity,
            subtotal: item.precio_referencial * item.quantity
        }))
    };

    try {
      const response = await fetch(`${API_URL}/api/purchases`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (data.ok) {
            alert(`¡Compra Confirmada! ID de transacción: ${data.purchaseId}. Gracias por su preferencia.`);
            
            // Notificar a la ventana padre para limpiar el carrito del escenario
            if (window.opener && !window.opener.closed && currentScenario) {
                window.opener.postMessage({
                    type: 'CLEAR_CART',
                    scenario: currentScenario
                }, window.location.origin);
            }
            
            // Limpiar storage temporal
            localStorage.removeItem('tempCartData');
            localStorage.removeItem('tempCartScenario');
            
            // Cerrar pestaña
            window.close();
        } else {
            alert("Hubo un error al procesar la compra: " + data.message);
        }

    } catch (error) {
        console.error("Error de red:", error);
        alert("Error al conectar con el servidor.");
    }
  };

  return (
    <ProtectedRoute>
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.headerRow}>
            <h1 className={styles.title}>Tu Carrito {currentScenario && `- Escenario ${currentScenario}`}</h1>
            {cartItems.length > 0 && (
                <button onClick={clearCart} className={styles.clearBtn}>
                    Vaciar todo 🗑️
                </button>
            )}
        </div>
        
        {cartItems.length === 0 ? (
          <div className={styles.emptyState}>
              <p>Cargando carrito...</p>
          </div>
        ) : (
          <div className={styles.list}>
            {cartItems.map((item) => (
              <div key={item.id} className={styles.item}>
                <div className={styles.info}>
                    <span className={styles.name}>{item.nombre}</span>
                    <span className={styles.base}>{item.base_licor}</span>
                    <span className={styles.unitPrice}>
                        Unitario: ${parseFloat(item.precio_referencial).toFixed(2)}
                    </span>
                </div>

                <div className={styles.controls}>
                    <div className={styles.quantityWrapper}>
                        <button 
                            className={styles.qtyBtn} 
                            onClick={() => updateQuantity(item.id, -1)}
                            disabled={item.quantity <= 1}
                        >
                            -
                        </button>
                        <span className={styles.quantity}>{item.quantity}</span>
                        <button 
                            className={styles.qtyBtn} 
                            onClick={() => updateQuantity(item.id, 1)}
                        >
                            +
                        </button>
                    </div>
                    
                    <div className={styles.priceColumn}>
                        <span className={styles.subtotal}>
                            ${(parseFloat(item.precio_referencial) * item.quantity).toFixed(2)}
                        </span>
                        <button 
                            onClick={() => removeItem(item.id)} 
                            className={styles.removeBtn}
                            title="Eliminar producto"
                        >
                            ✕
                        </button>
                    </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className={styles.footer}>
            <div className={styles.totalRow}>
                <span>Total a Pagar:</span>
                <span>${total.toFixed(2)}</span>
            </div>
            <button 
                onClick={handleConfirm} 
                className={styles.confirmBtn}
                disabled={cartItems.length === 0}
            >
                Confirmar Compra
            </button>
        </div>
      </div>
    </div>
    </ProtectedRoute>
  );
}