import { Link } from 'react-router-dom';

const VARIANT_CLASSES = {
  primary:
    'bg-[#C8A45D] text-[#0E0E0F] border border-[#C8A45D] hover:bg-[#D9BC82] hover:border-[#D9BC82]',
  secondary:
    'bg-transparent text-[#F3EBDD] border border-[#F3EBDD]/45 hover:border-[#C8A45D] hover:text-[#C8A45D]',
  subtle:
    'bg-[#19191C] text-[#F3EBDD] border border-[#F3EBDD]/15 hover:border-[#C8A45D]/70 hover:text-[#C8A45D]',
  ghost:
    'bg-transparent text-[#C8A45D] border-0 px-0 py-0 hover:text-[#F3EBDD]',
};

const SIZE_CLASSES = {
  sm: 'px-5 py-2.5 text-[0.72rem]',
  md: 'px-7 py-3.5 text-[0.76rem]',
  lg: 'px-8 py-4 text-[0.78rem]',
};

export default function Button({
  children,
  to,
  href,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const baseClasses =
    variant === 'ghost'
      ? `inline-flex items-center gap-2.5 uppercase tracking-[0.2em] font-medium transition-colors duration-300 cursor-pointer ${VARIANT_CLASSES.ghost} ${className}`
      : `inline-flex items-center justify-center gap-2.5 uppercase tracking-[0.2em] font-medium transition-all duration-300 cursor-pointer rounded-none ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`;

  if (to) {
    return (
      <Link to={to} className={baseClasses} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={baseClasses} {...props}>
        {children}
      </a>
    );
  }

  return (
    <button type={type} className={baseClasses} {...props}>
      {children}
    </button>
  );
}
