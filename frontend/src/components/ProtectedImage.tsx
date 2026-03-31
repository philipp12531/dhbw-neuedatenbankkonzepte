import { useEffect, useState } from 'react';
import api from '../api/client';

interface ProtectedImageProps {
  src: string;
  alt: string;
  className?: string;
  isOwn: boolean;
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL || `http://localhost:3000`;

export const ProtectedImage = ({ src, alt, className, isOwn }: ProtectedImageProps) => {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    let localObjectUrl: string | null = null;

    const loadProtectedImage = async () => {
      setFailed(false);

      if (!src.startsWith('/api/imaging/')) {
        setObjectUrl(src);
        return;
      }

      try {
        const response = await api.get(`${BASE_URL}${src}`, { responseType: 'blob' });
        localObjectUrl = URL.createObjectURL(response.data as Blob);
        if (!isCancelled) {
          setObjectUrl(localObjectUrl);
        }
      } catch {
        if (!isCancelled) {
          setFailed(true);
          setObjectUrl(null);
        }
      }
    };

    void loadProtectedImage();

    return () => {
      isCancelled = true;
      if (localObjectUrl) {
        URL.revokeObjectURL(localObjectUrl);
      }
    };
  }, [src]);

  if (failed && isOwn) {
    return <div className='text-xs text-white'>Bild konnte nicht geladen werden</div>;
  } else if (failed && !isOwn) {
    return <div className='text-xs text-gray-500'>Bild konnte nicht geladen werden</div>;
  }

  if (isOwn) {
    if (!objectUrl) {
      return <div className="text-xs text-white">Bild wird geladen...</div>;
    }
  } else {
    if (!objectUrl) {
      return <div className="text-xs text-gray-500">Bild wird geladen...</div>;
    }
  }

  return <img src={objectUrl} alt={alt} className={className} />;
};

