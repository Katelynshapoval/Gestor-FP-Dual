import { Component } from "react";
import EstadoPagina, { referenciaError } from "../estados/EstadoPagina.jsx";

// A page that fails while drawing (unexpected data, a bug) would otherwise
// leave the whole window blank, menu included. This keeps the menu and shows
// what happened with a way out and a reference to quote. `resetKey` (the
// path) clears the error when the user moves to another page.
export default class PageErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null, referencia: null, resetKey: props.resetKey };
  }

  static getDerivedStateFromError(error) {
    return { error, referencia: referenciaError() };
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) return { error: null, referencia: null, resetKey: props.resetKey };
    return null;
  }

  componentDidCatch(error, info) {
    console.error(`[página] Error ${this.state.referencia} al mostrar la página:`, error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <EstadoPagina
        role="alert"
        codigo="Error"
        titulo="No se ha podido mostrar esta página"
        referencia={this.state.referencia}
        acciones={
          <>
            <button type="button" className="btn btn-primary" onClick={() => this.setState({ error: null, referencia: null })}>
              Reintentar
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => window.location.reload()}>
              Volver a cargar
            </button>
          </>
        }
      >
        Ha ocurrido un error inesperado. El menú sigue funcionando; si se repite, avisa al centro con la referencia de abajo.
      </EstadoPagina>
    );
  }
}
