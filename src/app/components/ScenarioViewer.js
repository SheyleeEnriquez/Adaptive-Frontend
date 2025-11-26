import React from 'react';
import styles from '../catalog/catalog.module.css'; 

const DEFAULT_IMG = "https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=400&q=80";

export default function ScenarioViewer({ customProducts, onProductClick, onAddToCart }) {

  const getGlobalClickCoords = (e) => {
    console.log("🎯 getGlobalClickCoords llamado");
    
    const grid = document.querySelector(`.${styles.productGrid}`);
    
    if (!grid) {
      console.error("❌ No se encontró el grid con clase:", styles.productGrid);
      return { x: 0, y: 0 };
    }
    
    const rect = grid.getBoundingClientRect();
    console.log("📐 Rect del grid:", rect);
    console.log("🖱️ Click absoluto:", { clientX: e.clientX, clientY: e.clientY });

    const coords = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height
    };

    console.log("✅ Coordenadas calculadas (0-1):", coords);
    return coords;
  };

  const handleCardClick = (e, product, index) => {
    console.log("🃏 handleCardClick - Producto:", product?.nombre, "Index:", index);
    
    if (!onProductClick) {
      console.warn("⚠️ onProductClick no está definido");
      return;
    }

    const coords = getGlobalClickCoords(e);

    const clickData = {
      x: coords.x,
      y: coords.y,
      productIndex: index,
      product,
      type: "card_click"
    };

    console.log("📤 Enviando datos de click:", clickData);
    onProductClick(clickData);
  };

  const handleButtonClick = (e, product, index) => {
    console.log("🛒 handleButtonClick - Producto:", product?.nombre);
    e.stopPropagation();

    if (!onProductClick) {
      console.warn("⚠️ onProductClick no está definido");
      return;
    }

    const coords = getGlobalClickCoords(e);

    const clickData = {
      x: coords.x,
      y: coords.y,
      productIndex: index,
      product,
      type: "add_to_cart"
    };

    console.log("📤 Enviando datos de botón:", clickData);
    onProductClick(clickData);

    if (onAddToCart) {
      onAddToCart(e, product);
    } else {
      console.warn("⚠️ onAddToCart no está definido");
    }
  };

  console.log("🔄 ScenarioViewer renderizando con", customProducts?.length, "productos");

  return (
    <div className={styles.productGrid}>
      {customProducts.map((product, index) => {
        if (!product) {
          console.log(`⬜ Slot ${index} vacío`);
          return <div key={index} className={styles.emptySlot}></div>;
        }

        return (
          <div 
            key={`${product.id}-${index}`} 
            className={styles.productCard}
            onClick={(e) => handleCardClick(e, product, index)}
          >
            <div className={styles.imageContainer}>
                <img 
                  src={product.image_url || DEFAULT_IMG} 
                  alt={product.nombre} 
                  className={styles.productImage} 
                />
            </div>

            <div className={styles.cardContent}>
                <h3 className={styles.productName}>{product.nombre}</h3>
                <div className={styles.productDetails}>
                  <span className={styles.productPrice}>
                    ${product.precio_referencial || '0.00'}
                  </span>
                  <span className={styles.productBase}>{product.base_licor}</span>
                </div>
                
                <button 
                  className={styles.addToCartButton}
                  onClick={(e) => handleButtonClick(e, product, index)}
                >
                  <span style={{marginRight: '5px', fontSize:'1.2em'}}>+</span> Agregar
                </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}