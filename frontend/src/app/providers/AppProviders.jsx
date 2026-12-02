import { Toaster } from 'sonner';
import { AuthProvider } from './AuthProvider';

export function AppProviders({ children }) {
  return (
    <AuthProvider>
      {children}
      <Toaster
        position="bottom-right"
        richColors
        closeButton
        toastOptions={{
          className: 'font-sans',
        }}
      />
    </AuthProvider>
  );
}
