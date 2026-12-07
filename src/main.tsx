import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Error inesperado en la aplicación' };
  }

  componentDidCatch(error: Error) {
    console.error('Aether Chess ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-[#121417] text-slate-100 flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md rounded-2xl border border-rose-500/40 bg-[#191c21] p-6 shadow-2xl">
            <h2 className="text-lg font-extrabold text-rose-400">Se produjo un error</h2>
            <p className="mt-2 text-xs text-slate-300 font-mono">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#81b64c] px-4 py-2 text-xs font-bold text-[#111b0d] hover:bg-[#91c45b] cursor-pointer"
            >
              Recargar Juego
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
