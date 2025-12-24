import React, { useState } from "react";
import { Modal, Button, Table } from "react-bootstrap";
import ConfirmModal from "./ConfirmModal";

function formatPersianDate(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const persianMonths = [
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند",
  ];
  const monthName = persianMonths[month - 1];
  return `${day} ${monthName} ${year}`;
}

function formatTuition(value) {
  if (!value) return "—";
  const num = Number(value.toString().replace(/,/g, ""));
  return isNaN(num) ? "—" : num.toLocaleString("fa-IR") + " تومان";
}

function EventDetailsModal({ show, handleClose, event, onDelete, onEdit }) {
  const [showDescription, setShowDescription] = useState(false);
  const [visible, setVisible] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const toggleDescription = () => {
    if (!showDescription) {
      setShowDescription(true);
      setTimeout(() => setVisible(true));
    } else {
      setVisible(false);
      setTimeout(() => setShowDescription(false));
    }
  };

  if (!event) return null;

  return (
    <Modal show={show} onHide={handleClose} centered>
      <Modal.Header closeButton></Modal.Header>

      <Modal.Body style={{ direction: "rtl", textAlign: "right" }}>
        <Table
          bordered
          hover
          responsive
          style={{ fontSize: "15px", marginBottom: "10px" }}
        >
          <tbody>
            <tr>
              <td>
                <strong>
                  {event.eventTitle === "بازدید علمی"
                    ? "عنوان بازدید"
                    : "عنوان فعالیت"}
                </strong>
              </td>
              <td>{`${event.eventTitle} ${event.title}`}</td>
            </tr>
            <tr>
              <td>
                <strong>مکان برگزاری</strong>
              </td>
              <td>{event.location}</td>
            </tr>
            <tr>
              <td>
                <strong>
                  {event.eventTitle === "بازدید علمی" ? "مربی همراه" : "مدرس"}
                </strong>
              </td>
              <td>{event.teacher}</td>
            </tr>
            <tr>
              <td>
                <strong>مخاطب</strong>
              </td>
              <td>{event.userRole}</td>
            </tr>
            {event.eventTitle === "بازدید علمی" && (
              <>
                <tr>
                  <td>
                    <strong>تعداد نفرات</strong>
                  </td>
                  <td>{event.peapleNumber}</td>
                </tr>
                <tr>
                  <td>
                    <strong>مرکز آموزشی</strong>
                  </td>
                  <td>{event.school}</td>
                </tr>
                <tr>
                  <td>
                    <strong>مدریت مرکز آموزشی</strong>
                  </td>
                  <td>{event.manager}</td>
                </tr>
                <tr>
                  <td>
                    <strong>تلفن همراه</strong>
                  </td>
                  <td>{event.phoneNumber}</td>
                </tr>
              </>
            )}
            <tr>
              <td>
                <strong>بازه زمانی</strong>
              </td>
              <td>{event.timeRange}</td>
            </tr>
            <tr>
              <td>
                <strong>
                  <strong>
                    {event.eventTitle === "بازدید علمی"
                      ? "هزینه دریافتی"
                      : "شهریه"}
                  </strong>
                </strong>
              </td>
              <td>{formatTuition(event.tuition)}</td>
            </tr>

            <tr>
              <td>
                <strong>تاریخ</strong>
              </td>
              <td>{formatPersianDate(event.dateKey)}</td>
            </tr>
          </tbody>
        </Table>

        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            toggleDescription();
          }}
          style={{
            display: "inline-block",
            marginBottom: "10px",
            color: "#040052",
            textDecoration: "underline",
            cursor: "pointer",
            fontSize: "14px",
          }}
        >
          {showDescription
            ? "مخفی کردن توضیحات تکمیلی"
            : "نمایش توضیحات تکمیلی"}
        </a>

        {showDescription && (
          <div
            style={{
              backgroundColor: "#f5f5f5",
              border: "1px solid #ddd",
              borderRadius: "8px",
              padding: "15px",
              fontSize: "15px",
              lineHeight: "1.8",
              color: "#333",
              transition: "opacity 0.3s ease",
              opacity: visible ? 1 : 0,
            }}
          >
            <strong>توضیحات تکمیلی:</strong>
            <br />
            {event.description || "ندارد"}
          </div>
        )}
      </Modal.Body>

      <Modal.Footer>
        <div className="col-12 d-flex gap-2">
          <Button
            className="w-50"
            variant="danger"
            onClick={() => setShowConfirm(true)}
          >
            حذف رویداد
          </Button>

          <ConfirmModal
            show={showConfirm}
            title="حذف رویداد"
            message="آیا مطمئن هستید که می‌خواهید این رویداد را حذف کنید؟"
            onConfirm={() => {
              onDelete(event.id, event.dateKey);
              setShowConfirm(false);
              handleClose();
            }}
            onCancel={() => setShowConfirm(false)}
          />
          <Button
            className="w-50"
            variant="success"
            onClick={() => {
              handleClose();
              if (onEdit) onEdit(event);
            }}
          >
            ویرایش رویداد
          </Button>
        </div>
      </Modal.Footer>
    </Modal>
  );
}

export default EventDetailsModal;
