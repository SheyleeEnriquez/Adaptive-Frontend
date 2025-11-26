'use client';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import styles from './Carousel.module.css';

const images = [
   '/images/coctel8.jpg',
  '/images/Coctel3.jpg',
  //'/images/coctel4.jpg',
  //'/images/coctel5.jpg',
  '/images/coctel6.jpg',
  '/images/coctel7.jpg',
];

export default function Carousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      const nextIndex = (currentIndex + 1) % images.length;
      setCurrentIndex(nextIndex);
    }, 3000);

    return () => clearTimeout(timer);
  }, [currentIndex]);

  return (
    <div className={styles.carouselContainer}>
      {images.map((src, index) => (
        <div
          key={index}
          className={`${styles.slide} ${
            index === currentIndex ? styles.active : ''
          }`}
        >
          <Image
            src={src}
            alt={`Cóctel de muestra ${index + 1}`}
            fill
            style={{ objectFit: 'cover' }}
            priority={index === 0}
          />
        </div>
      ))}
    </div>
  );
}