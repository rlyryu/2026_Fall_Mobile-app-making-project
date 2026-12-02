/**
 * App-wide message boxes in the app's own design. Use these instead of React Native's `Alert`.
 * `DialogProvider` is mounted once inside the Paper provider (see `_layout`).
 */
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MessageDialog } from './message-dialog';

interface Question {
  title: string;
  message: string;
  confirmLabel: string;
  /** Runs after the box has closed. */
  onConfirm: () => void;
}

export interface Dialogs {
  /** Information with one OK button. */
  notify: (title: string, message?: string) => void;
  /** The generic "something went wrong" box. */
  notifyError: () => void;
  /** A question with Cancel and a confirm button. */
  confirm: (question: Question) => void;
}

type Open = { title: string; message?: string; question?: Question };

const DialogContext = createContext<Dialogs | null>(null);

export function DialogProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<Open | null>(null);

  const dialogs = useMemo<Dialogs>(
    () => ({
      notify: (title, message) => setOpen({ title, message }),
      notifyError: () => setOpen({ title: t('common.errorTitle'), message: t('common.errorGeneric') }),
      confirm: (question) => setOpen({ title: question.title, message: question.message, question }),
    }),
    [t],
  );

  return (
    <DialogContext.Provider value={dialogs}>
      {children}
      {open ? (
        <MessageDialog
          title={open.title}
          lines={open.message ? [open.message] : []}
          confirmLabel={open.question?.confirmLabel ?? t('common.ok')}
          onCancel={open.question ? () => setOpen(null) : undefined}
          onConfirm={() => {
            const question = open.question;
            setOpen(null);
            question?.onConfirm();
          }}
        />
      ) : null}
    </DialogContext.Provider>
  );
}

export function useDialogs(): Dialogs {
  const dialogs = useContext(DialogContext);
  if (!dialogs) throw new Error('useDialogs must be used inside <DialogProvider>');
  return dialogs;
}
