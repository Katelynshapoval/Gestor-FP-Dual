import { Component } from "react";
import StateCard from "../ui/StateCard.jsx";

// A page that fails while drawing (unexpected data, a bug) would otherwise
// leave the whole window blank, menu included. This keeps the menu and shows
// what happened with a way out. `resetKey` (the path) clears the error when the
// user moves to another page.
export default class PageErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, resetKey: props.resetKey };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey };
    return null;
  }

  componentDidCatch(error, info) {
    console.error("[página] Error al mostrar la página:", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto w-full max-w-xl px-4 py-12">
        <StateCard role="alert">
          <p className="font-semibold text-charcoal-950">No se ha podido mostrar esta página.</p>
          <p className="mt-2 text-sm text-muted">
            Ha ocurrido un error inesperado. Vuelve a cargar la página; si se repite, avisa al centro.
          </p>
          <button type="button" className="btn btn-secondary btn-sm mt-4" onClick={() => window.location.reload()}>
            Volver a cargar
          </button>
        </StateCard>
      </div>
    );
  }
}
