'use client';
import { useState } from 'react';

export default function Gallery({ images, alt }) {
  const [i, setI] = useState(0);
  return (
    <div className="gallery">
      <div className="gallery__main"><img src={images[i]} alt={alt} /></div>
      <div className="gallery__thumbs" role="list">
        {images.map((src, n) => (
          <button key={src} role="listitem" aria-current={n === i ? 'true' : undefined} aria-label={`Show image ${n + 1}`} onClick={() => setI(n)}><img src={src} alt="" /></button>
        ))}
      </div>
    </div>
  );
}
