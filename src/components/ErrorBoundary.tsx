import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Ocorreu um erro inesperado ao carregar o desafio.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; path?: string };
      if (parsed?.error?.includes('Missing or insufficient permissions')) {
        readable = 'Sem permissão para acessar esses dados. Verifique sua conta ou recarregue a página.';
      } else if (parsed?.error?.includes('Quota exceeded')) {
        readable = 'Limite diário gratuito do banco de dados atingido. Ele será renovado amanhã.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        readable = error.message;
      }
    }
    return { hasError: true, errorMessage: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F4] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E3E7DF] rounded-2xl p-8 text-center">
            <h2 className="font-display text-2xl font-semibold text-[#16211A] mb-3">
              Ops, algo saiu do ritmo
            </h2>
            <p className="text-sm text-[#5A675E] leading-relaxed mb-6">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#176B4B] hover:bg-[#11533A] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
