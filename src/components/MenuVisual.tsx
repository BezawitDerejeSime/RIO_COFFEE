import { useEffect, useState } from 'react';
import { Coffee } from 'lucide-react';

interface MenuVisualProps {
  imageUrl: string;
  imgClassName?: string;
  title: string;
  priority?: boolean;
  className?: string;
}

export function MenuVisual({
  imageUrl,
  imgClassName,
  title,
  priority = false,
  className = '',
}: MenuVisualProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [imageUrl]);

  if (!imageUrl || hasError) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[#1C1B19] p-4 text-center text-[#D49A2A] ${className}`}
      >
        <Coffee className="h-8 w-8 opacity-80" aria-hidden="true" />
        <span className="line-clamp-2 text-xs font-medium text-neutral-300">{title}</span>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#141414] ${className}`}>
      <img
        src={imageUrl}
        alt={title}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setHasError(true)}
        className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
          imgClassName ?? 'object-center'
        }`}
      />
    </div>
  );
}
