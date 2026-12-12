import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'មានបញ្ហាបច្ចេកទេសបណ្តោះអាសន្ន។',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF5EC] dark:bg-[#0F141E] p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#DFD2BE] dark:border-slate-700 bg-white dark:bg-[#18202F] p-6 text-center space-y-4 shadow-lg">
            <h2 className="text-lg font-bold text-stone-900 dark:text-white">
              មានបញ្ហាក្នុងការបង្ហាញទំព័រ
            </h2>
            <p className="text-xs text-stone-600 dark:text-slate-300 leading-relaxed">
              សូមផ្ទុកទំព័រឡើងវិញដើម្បីបន្តការសិក្សា។
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
            >
              ផ្ទុកទំព័រឡើងវិញ
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
