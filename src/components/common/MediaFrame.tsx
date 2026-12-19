import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface MediaFrameProps {
  src: string;
  alt: string;
  aspectClass?: string;
  className?: string;
  imageClassName?: string;
  objectPosition?: string;
  loading?: 'lazy' | 'eager';
}

export const MediaFrame: React.FC<MediaFrameProps> = ({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  imageClassName = '',
  objectPosition = 'center',
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-[#EFEBE3] dark:bg-[#231F1B] ${aspectClass} ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          style={{ objectPosition }}
          className={`w-full h-full object-cover transition-transform duration-700 ease-out ${imageClassName}`}
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#EFEBE3] via-[#E5DFD3] to-[#D8CEBF] dark:from-[#231F1B] dark:to-[#171412] text-[#6B6156]">
          <ImageOff className="w-6 h-6 mb-2 opacity-60" strokeWidth={1.5} />
          <span className="font-serif text-lg text-[#1D1916] dark:text-[#F5F1EA]">Haven Hotel</span>
          <span className="text-xs mt-1 max-w-[220px] leading-relaxed">
            {alt}
          </span>
        </div>
      )}
    </div>
  );
};
