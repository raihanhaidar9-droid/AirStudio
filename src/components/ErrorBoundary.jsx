import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page panel" role="alert">
        <h2>Terjadi kesalahan</h2>
        <p>{this.state.error.message}</p>
        <button className="btn primary" onClick={() => window.location.reload()}>Muat ulang</button>
      </div>
    );
  }
}
