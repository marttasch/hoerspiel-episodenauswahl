import { motion, useReducedMotion } from 'motion/react';
import { HeartIcon } from '@/components/icons';
import { glassButton } from '@/lib/styles';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

/** Heart toggle (48 px, accent colour, pops when added). */
export function FavoriteButton({
  seriesId,
  episodeId,
  disabled = false,
  className,
}: {
  seriesId: string;
  /** Nothing to favourite yet (e.g. Zufall before the first pick): disabled. */
  episodeId: string | undefined;
  disabled?: boolean;
  className?: string;
}) {
  const isFavorite = useAppStore(
    (s) => episodeId !== undefined && (s.favorites[seriesId] ?? []).includes(episodeId),
  );
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const reducedMotion = useReducedMotion() ?? false;

  return (
    <button
      type="button"
      onClick={() => episodeId !== undefined && toggleFavorite(seriesId, episodeId)}
      disabled={episodeId === undefined || disabled}
      aria-pressed={isFavorite}
      aria-label={isFavorite ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen'}
      className={cn(
        glassButton,
        'text-accent',
        isFavorite && 'border-accent bg-accent-tint',
        className,
      )}
    >
      <motion.span
        key={isFavorite ? 'on' : 'off'}
        initial={isFavorite && !reducedMotion ? { scale: 0.5 } : false}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 500, damping: 14 }}
        className="flex"
      >
        <HeartIcon width={26} height={26} strokeWidth={2.25} fill={isFavorite ? 'currentColor' : 'none'} />
      </motion.span>
    </button>
  );
}
