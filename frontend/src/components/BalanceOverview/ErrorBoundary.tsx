import { Component, type ErrorInfo, type ReactNode } from 'react';
import styles from './BalanceOverview.module.css';

type ErrorBoundaryProps = {
  children: ReactNode;
  onRetry?: () => void;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // We should use real logging system in production
    console.error('Balance overview failed to render', error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className={styles.state} role="alert">
          <p>Something went wrong while showing transactions.</p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={this.handleRetry}
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
