import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let displayMessage = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed && typeof parsed.error === 'string') {
          displayMessage = `${parsed.error} (${parsed.operationType || 'operation'} on ${parsed.path || 'database'})`;
        }
      } catch {
        // Not JSON, keep raw message
      }

      return (
        <div className="min-h-screen bg-[#F4F7F5] text-[#18181B] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#DCE4DF] rounded-xl shadow-[0_8px_24px_rgba(6,78,59,0.08)] p-8">
            <p className="text-xs font-display font-bold text-[#EA580C] uppercase tracking-wider mb-2">
              Service Interruption
            </p>
            <h1 className="font-display text-2xl font-bold uppercase tracking-tight mb-3 text-[#18181B]">
              Something went wrong while loading this view
            </h1>
            <p className="text-sm text-[#52525B] leading-relaxed mb-6 break-words">
              {displayMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.hash = '#/';
                window.location.reload();
              }}
              className="px-5 py-2.5 text-sm font-display font-bold uppercase tracking-wider text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors cursor-pointer"
            >
              Return to Stand Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
