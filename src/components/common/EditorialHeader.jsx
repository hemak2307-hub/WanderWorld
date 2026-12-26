import { motion } from 'framer-motion';
import SmartImage from './SmartImage';

export default function EditorialHeader({
  eyebrow,
  title,
  description,
  image,
  alt,
  children,
  minHeight = 'min-h-[46vh] lg:min-h-[54vh]',
}) {
  return (
    <section
      className={`relative flex w-full items-end overflow-hidden border-b border-[#F3EBDD]/12 pt-28 pb-14 lg:pb-20 ${minHeight}`}
    >
      {image ? (
        <div className="absolute inset-0">
          <SmartImage
            src={image}
            alt={alt}
            priority
            showLoadingLabel={false}
            fallbackTitle={typeof title === 'string' ? title : 'WANDERWORLD'}
            className="h-full w-full"
            imgClassName="scale-[1.02]"
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0E0E0F] via-[#0E0E0F]/58 to-[#0E0E0F]/42"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0E0E0F]/72 via-[#0E0E0F]/22 to-[#0E0E0F]/38"
            />
          </SmartImage>
        </div>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,#231B16_0%,#0E0E0F_62%)]"
        />
      )}

      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 lg:px-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          {eyebrow && (
            <p className="text-[0.7rem] font-medium uppercase tracking-[0.28em] text-[#C8A45D]">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-4 font-serif text-4xl leading-[1.08] tracking-[-0.01em] text-[#F3EBDD] sm:text-5xl lg:text-6xl">
            {title}
          </h1>
          {description && (
            <p className="mt-5 max-w-2xl text-[1rem] leading-[1.75] text-[#F3EBDD]/82 sm:text-[1.05rem]">
              {description}
            </p>
          )}
          {children && <div className="mt-8">{children}</div>}
        </motion.div>
      </div>
    </section>
  );
}
