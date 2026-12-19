import React from 'react';

interface SectionHeadingProps {
  kicker?: string;
  title: string;
  description?: string;
  align?: 'left' | 'center';
  light?: boolean;
  className?: string;
}

export const SectionHeading: React.FC<SectionHeadingProps> = ({
  kicker,
  title,
  description,
  align = 'left',
  light = false,
  className = '',
}) => {
  const alignment = align === 'center' ? 'text-center mx-auto' : 'text-left';

  return (
    <div className={`max-w-2xl ${alignment} ${className}`}>
      {kicker && (
        <p
          className={`text-[11px] font-semibold uppercase tracking-[0.2em] mb-3.5 ${
            light ? 'text-[#DFBF86]' : 'text-[var(--accent-gold-strong)]'
          }`}
        >
          {kicker}
        </p>
      )}
      <h2
        className={`font-serif text-3xl sm:text-4xl lg:text-[46px] font-normal leading-[1.1] tracking-[-0.015em] ${
          light ? 'text-[#FCFBF8]' : 'text-[var(--text-primary)]'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-[15px] leading-[1.75] ${
            light ? 'text-[#DED7CA]' : 'text-[var(--text-muted)]'
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
};
