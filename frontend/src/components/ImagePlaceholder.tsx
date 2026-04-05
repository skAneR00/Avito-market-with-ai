import placeholder from '../assets/placeholder.svg';

export function ImagePlaceholder({
  className,
  alt = 'Изображение отсутствует',
}: {
  className?: string;
  alt?: string;
}) {
  return <img src={placeholder} alt={alt} className={className} />;
}
