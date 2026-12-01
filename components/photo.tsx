type Props = { src: string; alt: string; priority?: boolean; className?: string };

// Intrinsic sizes reserve the exact space before loading, keeping scroll triggers stable.
const sampleSizes: Record<string, readonly [number, number]> = {
  '/images/gallery-v3/sample-01.png': [1199, 1499],
  '/images/gallery-v3/sample-02.png': [750, 742],
  '/images/gallery-v3/sample-03.png': [1168, 1752],
  '/images/gallery-v3/sample-04.png': [736, 918],
  '/images/gallery-v3/sample-05.png': [736, 920],
};

export function Photo({ src, alt, priority = false, className }: Props) {
  const size = sampleSizes[src];
  return (
    <img className={className} src={src} alt={alt}
      width={size?.[0]} height={size?.[1]}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'} decoding="async" />
  );
}
