import React, { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform, MotionValue } from 'motion/react';

type SupportedTag = 'div' | 'section' | 'header' | 'footer' | 'article' | 'span' | 'h1' | 'h2' | 'p';

interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  x?: number;
  y?: number;
  className?: string;
  as?: SupportedTag;
}

const MOTION_TAGS = {
  div: motion.create('div'),
  section: motion.create('section'),
  header: motion.create('header'),
  footer: motion.create('footer'),
  article: motion.create('article'),
  span: motion.create('span'),
  h1: motion.create('h1'),
  h2: motion.create('h2'),
  p: motion.create('p'),
} as const;

export const FadeIn: React.FC<FadeInProps> = ({
  children,
  delay = 0,
  duration = 0.7,
  x = 0,
  y = 30,
  className = '',
  as = 'div',
}) => {
  const Component = MOTION_TAGS[as];
  return (
    <Component
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '50px', amount: 0 }}
      transition={{ duration, delay, ease: [0.25, 0.1, 0.25, 1] }}
      className={className}
    >
      {children}
    </Component>
  );
};

interface MagnetProps {
  children: React.ReactNode;
  padding?: number;
  strength?: number;
  activeTransition?: string;
  inactiveTransition?: string;
  className?: string;
  disabled?: boolean;
}

export const Magnet: React.FC<MagnetProps> = ({
  children,
  padding = 150,
  strength = 3,
  activeTransition = 'transform 0.3s ease-out',
  inactiveTransition = 'transform 0.6s ease-in-out',
  className = '',
  disabled = false,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [isPointerPressed, setIsPointerPressed] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled || isPointerPressed || e.buttons === 1) {
      if (offset.x !== 0 || offset.y !== 0) {
        setIsActive(false);
        setOffset({ x: 0, y: 0 });
      }
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const distX = Math.abs(e.clientX - centerX);
    const distY = Math.abs(e.clientY - centerY);

    if (distX < rect.width / 2 + padding && distY < rect.height / 2 + padding) {
      setIsActive(true);
      setOffset({
        x: (e.clientX - centerX) / strength,
        y: (e.clientY - centerY) / strength,
      });
    } else {
      setIsActive(false);
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleMouseLeave = () => {
    setIsActive(false);
    setIsPointerPressed(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseDown={() => {
        setIsPointerPressed(true);
        setIsActive(false);
        setOffset({ x: 0, y: 0 });
      }}
      onMouseUp={() => setIsPointerPressed(false)}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: isActive ? activeTransition : inactiveTransition,
        willChange: 'transform',
      }}
    >
      {children}
    </div>
  );
};

interface AnimatedCharProps {
  char: string;
  progress: MotionValue<number>;
  range: [number, number];
}

const AnimatedChar: React.FC<AnimatedCharProps> = ({ char, progress, range }) => {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <span className="relative inline-block">
      <span className="opacity-20">{char === ' ' ? '\u00A0' : char}</span>
      <motion.span style={{ opacity }} className="absolute inset-0">
        {char === ' ' ? '\u00A0' : char}
      </motion.span>
    </span>
  );
};

interface AnimatedTextProps {
  text: string;
  className?: string;
}

export const AnimatedText: React.FC<AnimatedTextProps> = ({ text, className = '' }) => {
  const containerRef = useRef<HTMLParagraphElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.8', 'end 0.2'],
  });

  const words = useMemo(() => text.split(' '), [text]);
  const totalChars = text.length;

  let charCursor = 0;

  return (
    <p ref={containerRef} className={className}>
      {words.map((word, wordIdx) => {
        const chars = word.split('');
        const wordNode = (
          <span key={`${word}-${wordIdx}`} className="inline-block whitespace-nowrap">
            {chars.map((char, cIdx) => {
              const start = charCursor / Math.max(1, totalChars);
              const end = (charCursor + 1) / Math.max(1, totalChars);
              charCursor += 1;
              return (
                <AnimatedChar
                  key={`${char}-${cIdx}`}
                  char={char}
                  progress={scrollYProgress}
                  range={[start, end]}
                />
              );
            })}
          </span>
        );
        if (wordIdx < words.length - 1) {
          charCursor += 1;
        }
        return (
          <React.Fragment key={`frag-${wordIdx}`}>
            {wordNode}
            {wordIdx < words.length - 1 ? ' ' : null}
          </React.Fragment>
        );
      })}
    </p>
  );
};

interface ScentLabPrimaryButtonProps {
  label?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ScentLabPrimaryButton: React.FC<ScentLabPrimaryButtonProps> = ({
  label = 'OPEN 3D LAB',
  icon,
  onClick,
  className = '',
  size = 'lg',
}) => {
  const sizeClasses =
    size === 'sm'
      ? 'px-4 py-1.5 text-[11px] sm:text-xs'
      : size === 'md'
      ? 'px-6 py-2.5 text-xs sm:text-sm'
      : 'px-8 py-3 sm:px-10 sm:py-3.5 md:px-12 md:py-4 text-xs sm:text-sm md:text-base';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`scentlab-primary-btn rounded-full ${sizeClasses} font-medium uppercase tracking-widest text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${className}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
};

export const ContactButton = ScentLabPrimaryButton;

interface GhostPillButtonProps {
  label?: string;
  onClick?: () => void;
  className?: string;
}

export const GhostPillButton: React.FC<GhostPillButtonProps> = ({
  label = 'LOAD IN 3D LAB',
  onClick,
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border-2 border-[#D7E2EA] px-6 py-2.5 sm:px-9 sm:py-3 text-xs sm:text-sm md:text-base font-medium uppercase tracking-widest text-[#D7E2EA] transition-colors duration-200 hover:bg-[#D7E2EA]/10 whitespace-nowrap shrink-0 cursor-pointer ${className}`}
    >
      {label}
    </button>
  );
};

export const LiveProjectButton = GhostPillButton;
