import { useState } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import "../css/holidaysStyle.css";

function CustomHolidays({
  show,
  handleClose,
  onSave,
  holidays,
  setToastContent,
  setShowToast,
}) {
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [title, setTitle] = useState("");

  const handleSubmit = () => {
    if (day && month && year && title) {
      const holidayObj = {
        year: parseInt(year),
        month: parseInt(month),
        day: parseInt(day),
        title: title.trim(),
      };

      const exists = holidays.some(
        (h) =>
          h.year === holidayObj.year &&
          h.month === holidayObj.month &&
          h.day === holidayObj.day
      );

      if (exists) {
        setToastContent({
          title: "خطا",
          message: "این روز از قبل تعطیل است!",
          variant: "danger",
        });
        setShowToast(true);
        return;
      }

      onSave(holidayObj);

      setDay("");
      setMonth("");
      setYear("");
      setTitle("");
      handleClose();
    }
  };
  const handleCloseAndClear = () => {
    setDay("");
    setMonth("");
    setYear("");
    setTitle("");
    handleClose();
  };

  return (
    <Modal
      className="my-custom-modal"
      show={show}
      onHide={handleCloseAndClear}
      centered
    >
      <Modal.Header
        closeButton
        onHide={handleCloseAndClear}
        className="border-0"
      ></Modal.Header>

      <Modal.Body className="border-0 Mo">
        <Form>
          <div className="d-flex gap-2">
            <div className="col-4 position-relative flex-fill">
              <input
                className="form-control text-center P"
                id="dayInput"
                placeholder="روز"
                onFocus={(e) => (e.target.placeholder = " ")}
                onBlur={(e) => (e.target.placeholder = "روز")}
                value={day}
                onChange={(e) => setDay(e.target.value)}
              />
              <label htmlFor="dayInput" className="floating-label">
                روز
              </label>
            </div>

            <div className="col-4 position-relative flex-fill">
              <select
                className={`form-select ${month !== "" ? "selected" : ""}`}
                id="monthInput"
                placeholder="روز"
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                onClick={(e) => {
                  const firstOption = e.target.options[0];
                  if (firstOption.disabled) {
                    firstOption.text = "";
                    firstOption.disabled = false;
                  }
                }}
                onBlur={(e) => {
                  const firstOption = e.target.options[0];
                  if (e.target.selectedIndex === 0) {
                    firstOption.text = "ماه";
                    firstOption.disabled = true;
                    e.target.selectedIndex = 0;
                  }
                }}
              >
                <option value="" disabled hidden>ماه</option>
                <option value=""></option>
                <option value="1">فروردین</option>
                <option value="2">اردیبهشت</option>
                <option value="3">خرداد</option>
                <option value="4">تیر</option>
                <option value="5">مرداد</option>
                <option value="6">شهریور</option>
                <option value="7">مهر</option>
                <option value="8">آبان</option>
                <option value="9">آذر</option>
                <option value="10">دی</option>
                <option value="11">بهمن</option>
                <option value="12">اسفند</option>
              </select>
              <label htmlFor="monthInput" className="floating-label">
                ماه
              </label>
            </div>

            <div className="col-4 position-relative flex-fill">
              <input
                className="form-control text-center P"
                id="yearInput"
                placeholder="سال"
                onFocus={(e) => (e.target.placeholder = " ")}
                onBlur={(e) => (e.target.placeholder = "سال")}
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
              <label htmlFor="yearInput" className="floating-label">
                سال
              </label>
            </div>
          </div>
          <div className="d-flex gap-2 mt-3">
            <div className="col-4 position-relative flex-fill">
              <input
                className="form-control P"
                id="titleInput"
                placeholder="عنوان تعطیلات"
                onFocus={(e) => (e.target.placeholder = " ")}
                onBlur={(e) => (e.target.placeholder = "عنوان تعطیلات")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <label htmlFor="titleInput" className="floating-label">
                عنوان تعطیلات
              </label>
            </div>
          </div>
        </Form>
      </Modal.Body>
      <Modal.Footer className="border-0 w-100">
        <Button
          className="btn btn-primary w-100 BTN2"
          variant="primary"
          onClick={handleSubmit}
        >
          تایید
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default CustomHolidays;
