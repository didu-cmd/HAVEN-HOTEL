import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected display error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Haven Hotel UI boundary caught:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] text-[#1C1B19] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full border border-[#E0D8CC] bg-white p-8 text-center">
            <h1 className="font-serif text-3xl font-medium mb-3">
              Haven Hotel
            </h1>
            <p className="text-sm text-[#6E6256] leading-relaxed mb-6">
              Something interrupted this view. Please reload the page to return
              to the booking experience.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#1C1B19] text-[#FAF8F4] text-sm font-medium hover:bg-[#2A2825] transition-colors cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
