import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Une erreur inattendue est survenue.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('GraceNotes ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Une erreur inattendue est survenue lors du chargement de votre sanctuaire.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendly = `Erreur d’accès à la base de données (${parsed.operationType}) : ${parsed.error}`;
        }
      } catch {
        friendly = this.state.message || friendly;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] dark:bg-[#15110F] px-6">
          <div className="max-w-md w-full bg-white dark:bg-[#201A17] border border-[#E5DCCF] dark:border-[#3A302A] rounded-2xl p-8 text-center">
            <h1 className="font-display text-3xl font-semibold text-[#2C221E] dark:text-[#F4EFE6]">
              Rétablissement paisible
            </h1>
            <p className="mt-3 text-sm text-[#6E5E53] dark:text-[#B9ADA2] leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 rounded-lg bg-[#6D2932] text-white text-sm font-medium hover:bg-[#582028] transition-colors"
            >
              Revenir à GraceNotes
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
