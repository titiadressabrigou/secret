'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import type { Product } from '@/lib/catalog';
import { getProductImageCandidates, productPlaceholderSrc } from '@/lib/product-images';

type Props = {
  product?: Product;
  candidates?: string[];
  alt: string;
  className?: string;
  onResolved?: (src: string) => void;
  priority?: boolean;
  sizes?: string;
  fetchPriority?: "high" | "low" | "auto";
};

export function SafeProductImage({
  product,
  candidates,
  alt,
  className,
  onResolved,
  priority = false,
  sizes,
  fetchPriority,
}: Props) {
  const candidateList = useMemo(() => {
    if (candidates?.length) return candidates;
    if (product) return getProductImageCandidates(product);
    return [productPlaceholderSrc];
  }, [candidates, product]);

  const [index, setIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(!priority);
  const [hasFailed, setHasFailed] = useState(false);
  const src = candidateList[index] || productPlaceholderSrc;

  return (
    <>
      {!priority && isLoading && !hasFailed && (
        <div className={`${className} animate-pulse bg-white/5 flex items-center justify-center`}>
          <div className="w-8 h-8 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      )}
      {hasFailed ? (
        <div className={`${className} flex items-center justify-center bg-[#e7e9ed] px-5 text-center text-xs font-semibold uppercase tracking-[0.12em] text-slate-500`} role="img" aria-label={`${alt} indisponível`}>
          Imagem indisponível
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          width={1200}
          height={1200}
          className={`${className} ${priority ? 'opacity-100' : isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}
          priority={priority}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          quality={85}
          sizes={sizes}
          fetchPriority={fetchPriority}
          onLoad={() => {
            setIsLoading(false);
            setHasFailed(false);
            onResolved?.(src);
          }}
          onError={() => {
            const nextIndex = index + 1;
            if (nextIndex < candidateList.length) {
              setIndex(nextIndex);
              return;
            }
            setIsLoading(false);
            setHasFailed(true);
          }}
        />
      )}
    </>
  );
}
