import * as React from 'react';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { cn } from '@/lib/utils';

/**
 * Segmented single choice (Radix RadioGroup): arrow keys move the selection,
 * each option is a `role="radio"` button. Styled after the "Darstellung" switch.
 */
function SegmentedControl({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="segmented-control"
      className={cn(
        'grid auto-cols-fr grid-flow-col overflow-hidden rounded-md border border-edge',
        className,
      )}
      {...props}
    />
  );
}

function SegmentedControlItem({
  className,
  ...props
}: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="segmented-control-item"
      className={cn(
        'label h-11 border-l border-edge text-[11px] tracking-[0.14em] text-muted first:border-l-0',
        'transition-colors outline-none focus-visible:-outline-offset-2',
        'data-[state=checked]:bg-text data-[state=checked]:font-bold data-[state=checked]:text-bg',
        className,
      )}
      {...props}
    />
  );
}

export { SegmentedControl, SegmentedControlItem };
