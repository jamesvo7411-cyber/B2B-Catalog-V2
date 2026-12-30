import React, { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';

type CataloguePhotoProps = React.ComponentProps<'img'> & {
  /** Shows the DT mark while loading; for frames large enough to carry it. */
  mark?: boolean;
};

/**
 * An <img> that keeps its frame looking finished while the photo downloads, instead of
 * showing the alt text and a half-drawn picture. The frame is the img's parent element:
 * index.css draws the woven placeholder on it, and the photo fades in on top.
 */
export const CataloguePhoto: React.FC<CataloguePhotoProps> = ({
  mark = false,
  ref,
  onLoad,
  onError,
  ...imgProps
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<'loading' | 'revealing' | 'ready' | 'failed'>('loading');

  useImperativeHandle(ref, () => imgRef.current as HTMLImageElement, []);

  // A photo the browser already holds shows at once. One that is on show stays on show when
  // its src changes, because that only swaps in a sharper or lighter copy of the same photo.
  useLayoutEffect(() => {
    const isHeld = Boolean(imgRef.current?.complete && imgRef.current.naturalWidth > 0);
    setStatus((current) => {
      if (current === 'ready' || current === 'revealing') return current;
      return isHeld ? 'ready' : 'loading';
    });
  }, [imgProps.src]);

  return (
    <img
      {...imgProps}
      ref={imgRef}
      data-photo={status}
      data-photo-mark={mark || undefined}
      onLoad={(event) => {
        onLoad?.(event);
        const img = event.currentTarget;
        const reveal = () => {
          if (!img.complete || img.naturalWidth === 0) return;
          setStatus((current) => (current === 'ready' ? current : 'revealing'));
        };
        // Large photos decode after they download; wait, so the fade never runs on a blank
        img.decode().then(reveal, reveal);
      }}
      onError={(event) => {
        setStatus('failed');
        onError?.(event);
      }}
      onAnimationEnd={() => setStatus('ready')}
    />
  );
};
