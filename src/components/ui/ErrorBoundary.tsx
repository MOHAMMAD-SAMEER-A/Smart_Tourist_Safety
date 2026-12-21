import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  label?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ErrorBoundary:${this.props.label ?? 'app'}]`, error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="panel p-6 m-4 text-center max-w-lg mx-auto">
        <div className="w-11 h-11 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center mx-auto mb-3">
          <AlertOctagon className="w-5 h-5" />
        </div>
        <h2 className="text-base font-bold text-ink-primary">
          {this.props.label ? `${this.props.label} encountered an issue` : 'Something went wrong'}
        </h2>
        <p className="text-xs text-ink-muted mt-1.5 font-mono break-words">
          {this.state.errorMessage}
        </p>
        <button
          type="button"
          onClick={this.handleReset}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-90 transition-opacity"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Retry View
        </button>
      </div>
    );
  }
}
