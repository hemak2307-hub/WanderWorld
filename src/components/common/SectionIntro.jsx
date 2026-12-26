export default function SectionIntro({
  eyebrow,
  title,
  description,
  align = 'left',
  className = '',
  titleClassName = '',
}) {
  const alignment =
    align === 'center' ? 'text-center items-center mx-auto' : 'text-left items-start';

  return (
    <div className={`flex flex-col max-w-2xl ${alignment} ${className}`}>
      {eyebrow && (
        <span className="text-[0.7rem] font-medium uppercase tracking-[0.28em] text-[#C8A45D]">
          {eyebrow}
        </span>
      )}
      <h2
        className={`mt-4 font-serif text-3xl leading-[1.14] tracking-[-0.01em] text-[#F3EBDD] sm:text-4xl lg:text-[2.85rem] ${titleClassName}`}
      >
        {title}
      </h2>
      {description && (
        <p className="mt-5 text-[0.98rem] leading-[1.75] text-[#C2B8A8] max-w-xl">
          {description}
        </p>
      )}
    </div>
  );
}
