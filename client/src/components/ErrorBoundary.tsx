import React from 'react';
import { Link } from 'react-router-dom';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[UI ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
          <h1 className="font-display text-2xl font-extrabold text-[#123B5D]">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            An unexpected UI error occurred. Please reload or return to the homepage.
          </p>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary"
            >
              Reload Page
            </button>
            <Link
              to="/"
              onClick={() => this.setState({ hasError: false })}
              className="btn-outline"
            >
              Home
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
