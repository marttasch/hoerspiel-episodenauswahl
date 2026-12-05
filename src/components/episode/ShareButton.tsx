import { useEffect, useState } from 'react';
import { CheckIcon, ShareIcon } from '@/components/icons';
import { glassButton } from '@/lib/styles';
import { cn } from '@/lib/utils';

/**
 * Shares `url` (default: the current page URL) via the system share sheet; where there is
 * none (most desktops), copies it and confirms with a tick for 2 s.
 */
export function ShareButton({
  title,
  url,
  disabled = false,
  className,
}: {
  title: string;
  url?: string;
  disabled?: boolean;
  className?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (status === 'idle') return;
    const timer = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const share = async () => {
    const shareUrl = url ?? window.location.href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, url: shareUrl });
      } catch {
        // Cancelled by the user – nothing to do.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={share}
        disabled={disabled}
        aria-label="Folge teilen"
        className={cn(glassButton, className)}
      >
        {status === 'copied' ? <CheckIcon width={22} height={22} /> : <ShareIcon width={22} height={22} />}
      </button>
      <p role="status" className="sr-only">
        {status === 'copied' ? 'Link kopiert' : status === 'failed' ? 'Link konnte nicht kopiert werden' : ''}
      </p>
    </>
  );
}
