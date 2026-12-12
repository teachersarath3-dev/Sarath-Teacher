interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
  lg: 'h-12 w-12 sm:h-14 sm:w-14',
  xl: 'h-16 w-16 sm:h-20 sm:w-20',
};

export default function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-[#11254A] ring-1 ring-[#D4AF37]/65 shadow-sm select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src="/assets/aistudio/image_17de8125_5ee198e0.jpg"
        alt="រៀនគួរ ភាសាខ្មែរ — បណ្ណាល័យអក្សរសាស្ត្រខ្មែរ"
        className="h-full w-full rounded-full object-cover scale-[1.06]"
        draggable={false}
      />
    </div>
  );
}
