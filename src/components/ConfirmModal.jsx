import React from "react";
import { Modal, Button } from "react-bootstrap";
import "../css/ConfirmModal.css"; 

const ConfirmModal = ({ show, message, onConfirm, onCancel }) => {
  return (
    <Modal
      show={show}
      onHide={onCancel}
      size="sm"
      centered
      dialogClassName="win-confirm-dialog"
      contentClassName="win-confirm-content"
    >
      <Modal.Body className="text-center">
        <p className="mb-3">{message || "آیا مطمئن هستید؟"}</p>
        <div className="d-flex justify-content-center gap-2">
          <Button
            variant="light"
            className="win-btn"
            onClick={onCancel}
          >
            لغو
          </Button>
          <Button
            variant="primary"
            className="win-btn"
            onClick={onConfirm}
          >
            تأیید
          </Button>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default ConfirmModal;
