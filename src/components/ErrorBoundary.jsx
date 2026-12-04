import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error, info) {
    console.error("Football UI render failed:", error, info.componentStack);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const page = this.props.scope === "page";
    return (
      <section role="alert" className="app-recovery">
        <div className="app-recovery-card">
          <h1>{page ? "Không thể hiển thị trang này" : "Không thể khởi tạo giao diện"}</h1>
          <p>Giao diện gặp lỗi khi xử lý dữ liệu. Hãy tải lại trang. Nếu lỗi tiếp diễn, mở Console (F12) để kiểm tra thông báo lỗi.</p>
          <div className="app-recovery-actions">
            <button type="button" onClick={() => window.location.reload()}>Tải lại trang</button>
            <a href={window.location.pathname + window.location.search + "#/"} onClick={() => this.setState({failed:false})}>Về trang chủ</a>
          </div>
        </div>
      </section>
    );
  }
}
