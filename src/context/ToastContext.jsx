import { createContext, useContext } from 'react';
import { Toaster, toast } from 'sonner';
import Icon from '../components/Icon';

const ToastContext = createContext(null);

// Keeps the existing `useToast().success(msg)` / `.error(msg)` call sites working
// unchanged across the app while swapping the rendering/animation to sonner.
const value = {
  success: (message) => toast.success(message),
  error: (message) => toast.error(message),
};

export function ToastProvider({ children }) {
  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toaster
        position="bottom-right"
        gap={10}
        toastOptions={{
          duration: 4000,
          unstyled: true,
          classNames: {
            toast:
              'flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg w-[min(360px,90vw)]',
            default: 'bg-surface border-border text-text',
            success: 'bg-brand text-white border-transparent',
            error: 'bg-danger text-white border-transparent',
            title: 'font-medium',
          },
        }}
        icons={{
          success: <Icon name="check_circle" filled size="20px" />,
          error: <Icon name="error" filled size="20px" />,
        }}
      />
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext);
