'use client';
import { useRef, useState } from 'react';
import Icon from './Icons';
import { pic } from '@/lib/image';

// Product photos: swipe the main image, use the arrows, or tap a thumbnail.
export default function Gallery({ images, alt }) {
  const [i, setI] = useState(0);
  const startX = useRef(null);
  const go = (n) => setI((n + images.length) % images.length);
  return (
    <div className="gallery">
      <div
        className="gallery__main"
        onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (startX.current == null) return;
          const dx = e.changedTouches[0].clientX - startX.current;
          if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
          startX.current = null;
        }}
      >
        <img key={images[i]} {...pic(images[i], '(min-width: 900px) 46vw, 100vw', 1080)} alt={i === 0 ? alt : `${alt}, photo ${i + 1}`} width="800" height="800" fetchPriority={i === 0 ? 'high' : undefined} />
        {images.length > 1 && (
          <>
            <button className="gallery__nav prev" onClick={() => go(i - 1)} aria-label="Previous photo"><Icon name="arrowLeft" /></button>
            <button className="gallery__nav next" onClick={() => go(i + 1)} aria-label="Next photo"><Icon name="arrowRight" /></button>
            <span className="gallery__count" aria-hidden="true">{i + 1} / {images.length}</span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="gallery__thumbs">
          {images.map((src, n) => (
            <button key={src} aria-current={n === i ? 'true' : undefined} aria-label={`Show photo ${n + 1}`} onClick={() => setI(n)}><img {...pic(src, '72px', 160)} alt="" loading="lazy" decoding="async" /></button>
          ))}
        </div>
      )}
    </div>
  );
}
