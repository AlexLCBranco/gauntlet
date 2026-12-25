import { Component, type ReactNode } from "react";

/**
 * GT-36: whatever bettracker's answer or kit holds, the widget never crashes: when the kit cannot draw it, the widget
 * says so (`what`: "The bets of 07/12"; `log`: the console's line; `from`: whose kit it is), keeps its title (and ⟳), and "Try again" asks bettracker again and draws
 * again. A new answer or a new kit (the key) draws again by itself.
 */
export class DrawBoundary extends Component<{ what: string; log: string; from?: string; retry?: () => void; waiting?: boolean; own: (e: { stopPropagation: () => void }) => void; version?: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  /** GT-90: a new answer (`version`) is tried again, without drawing what works from scratch: a note may be typed in there. */
  override componentDidUpdate(before: { version?: string }) {
    if (this.state.failed && before.version !== this.props.version) this.setState({ failed: false });
  }
  override componentDidCatch(error: unknown) {
    console.error(`[gauntlet] ${this.props.log}:`, error);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    const { what, from = "bettracker", retry, waiting, own } = this.props;
    return (
      <div className="gb-msg" data-testid="bets-message" data-broken="">
        {what} could not be drawn.
        <span>{from} sent something this page cannot show.</span>
        {retry && (
          <button
            type="button"
            className="gb-retry"
            data-testid="bets-retry"
            disabled={waiting}
            onPointerDown={own}
            onPointerUp={own}
            onClick={() => {
              retry();
              this.setState({ failed: false });
            }}
          >
            {waiting ? "Trying again in a few seconds…" : "Try again"}
          </button>
        )}
      </div>
    );
  }
}
