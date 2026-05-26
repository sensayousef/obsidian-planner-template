import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  crashed: boolean;
  error: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { crashed: false, error: "" };
  }

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : String(error);
    return { crashed: true, error: message };
  }

  handleReset = () => {
    this.setState({ crashed: false, error: "" });
  };

  render() {
    if (this.state.crashed) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div
          className="flex flex-col items-center justify-center gap-4 text-on-surface-variant"
          style={{ minHeight: 300, padding: 32 }}
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: 40, opacity: 0.4 }}
          >
            error
          </span>
          <p className="font-semibold text-on-surface" style={{ fontSize: 15 }}>
            Something went wrong on this page
          </p>
          <p
            className="text-center font-mono bg-surface-container rounded-lg px-4 py-2"
            style={{ fontSize: 11, maxWidth: 480, wordBreak: "break-word" }}
          >
            {this.state.error}
          </p>
          <button
            onClick={this.handleReset}
            className="bg-primary text-on-primary rounded-lg px-4 py-2 font-medium hover:opacity-90 transition-opacity"
            style={{ fontSize: 13 }}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
