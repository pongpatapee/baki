/**
 * Imperative wrapper around the themed bottom sheet.
 *
 *   const sheet = useActionSheet();
 *   sheet.show({ title: 'Routine', options: [{ label: 'Edit', onPress: edit }] });
 *   return <>{...}{sheet.element}</>;
 *
 * Both platforms use the app's own sheet (no native ActionSheetIOS), so `element` must be rendered
 * somewhere in the screen. Option handlers run after the sheet has closed.
 */
import { useCallback, useState, type ReactNode } from 'react';

import type { IconName } from '@/components/ui';
import { ActionSheet } from '@/components/workout/ActionSheet';

export interface SheetOption {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  icon?: IconName;
  /** Shows a checkmark. */
  selected?: boolean;
}

export interface SheetRequest {
  title?: string;
  message?: string;
  options: SheetOption[];
}

/** Runs `fn` once a just-dismissed sheet has finished animating out, before presenting another modal. */
export function afterSheet(fn: () => void): void {
  setTimeout(fn, 350);
}

export function useActionSheet(): { show: (req: SheetRequest) => void; element: ReactNode } {
  const [req, setReq] = useState<SheetRequest | null>(null);
  // Keep the last request while the sheet animates out, so its content doesn't vanish mid-fade.
  const [last, setLast] = useState<SheetRequest | null>(null);

  const show = useCallback((r: SheetRequest) => {
    setLast(r);
    setReq(r);
  }, []);

  const shown = req ?? last;
  const element = (
    <ActionSheet
      visible={req != null}
      title={shown?.title}
      subtitle={shown?.message}
      onClose={() => setReq(null)}
      options={(shown?.options ?? []).map((o, i) => ({
        key: `${i}-${o.label}`,
        label: o.label,
        icon: o.icon,
        destructive: o.destructive,
        selected: o.selected,
        onPress: o.onPress,
      }))}
    />
  );
  return { show, element };
}
