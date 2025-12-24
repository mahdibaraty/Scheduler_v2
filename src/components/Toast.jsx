import React, { useEffect } from "react";
import "../css/style.css";

function Toast({
  show,
  onClose,
  title = "اعلان",
  message = "پیغام تستی",
  variant = "success",
}) {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);

    const toastClass = variant === "success" ? "toast-success" : "toast-danger";
    const headerClass =
        variant === "success" ? "toast-success-header" : "toast-danger-header";

  return (
    show && (
      <div
        className="toast-container position-fixed bottom-0 start-0 p-3 m-3 ms-2"
        style={{ zIndex: 9999 }}
      >
        <div
          id="liveToast"
          className={`toast show ${toastClass}`}
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          style={{ direction: "rtl", minWidth: "250px" }}
        >
          <div className={`toast-header d-flex justify-content-between ${headerClass}`}>
            <strong className="">{title}</strong>
            <button
              type="button"
              className="btn-close btn-close-white me-2 ms-auto"
              onClick={onClose}
              aria-label="Close"
            ></button>
          </div>
          <div className="toast-body" style={{ textAlign: "right" }}>
            {message}
          </div>
        </div>
      </div>
    )
  );
}

export default Toast;
