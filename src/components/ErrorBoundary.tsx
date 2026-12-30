import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application Error:', error, info.componentStack);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      let friendlyText = 'Something went wrong while loading this page.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error?.toLowerCase().includes('quota')) {
          friendlyText = 'Daily database limit reached. Please try again tomorrow.';
        } else if (parsed.error?.toLowerCase().includes('permission')) {
          friendlyText = 'You do not have permission to access this resource.';
        }
      } catch {
        // Keep friendly default message
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F4F0] p-6 text-[#141414] dark:bg-[#0D0D0D] dark:text-white">
          <div className="w-full max-w-md rounded-2xl border border-[#DFDBD3] bg-white p-6 text-center shadow-xl dark:border-[#2A2A2A] dark:bg-[#161616]">
            <h1 className="font-display text-xl font-bold">Unable to load</h1>
            <p className="mt-2 text-sm text-[#6B6760] dark:text-[#9CA3AF]">{friendlyText}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#D49A2A] px-5 font-display text-sm font-bold text-[#0D0D0D] transition-colors hover:bg-[#E0A82E]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reload</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
