import React, { useState, useEffect, useMemo } from "react";
import "./css/style.css";
import "./css/calendar.css";
import Events from "./components/Events";
import { exportEventsToExcel } from "./lib/exportExcel";
import ConfirmModal from "./components/ConfirmModal";

import { TbCalendarX, TbCalendarPlus } from "react-icons/tb";
import {
  FiCalendar,
  FiBookOpen,
  FiChevronLeft,
  FiChevronRight,
  FiTrash2,
} from "react-icons/fi";
import { BiExport } from "react-icons/bi";
import { TiArrowForward } from "react-icons/ti";
import { MdOutlineSearch } from "react-icons/md";

import { Calendar } from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import weekends from "react-multi-date-picker/plugins/highlight_weekends";
import officialHolidays from "./lib/holidays";
import CustomHolidays from "./components/holidays";
import Toast from "./components/Toast";
import EventModal from "./components/EventModal";
import EventDetailsModal from "./components/EventDetailsModal";
import DateObject from "react-date-object";
import Searchbox from "./components/Searchbox";
import ExportModal from "./components/ExportModal";

function CustomButton({ direction, handleClick, disabled }) {
  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      style={{
        background: "transparent",
        border: "none",
        cursor: disabled ? "default" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "6px",
      }}
    >
      {direction === "right" ? (
        <FiChevronLeft size={25} color={disabled ? "gray" : "#040058"} />
      ) : (
        <FiChevronRight size={25} color={disabled ? "gray" : "#040058"} />
      )}
    </button>
  );
}

function App() {
  const [value, setValue] = useState(
    new DateObject({ calendar: persian, locale: persian_fa })
  );
  const weekDays = [
    "شنبه",
    "یک شنبه",
    "دوشنبه",
    "سه شنبه",
    "چهار شنبه",
    "پنجشنبه",
    "جمعه",
  ];
  const [holidays, setHolidays] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [modalKey, setModalKey] = useState(Date.now());
  const [clickedDate, setClickedDate] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [toastContent, setToastContent] = useState({
    title: "",
    message: "",
  });
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventsByDate, setEventsByDate] = useState({});
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [editingEvent, setEditingEvent] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const allEvents = useMemo(() => {
    const lists = Object.values(eventsByDate || {});
    // Ensure we only flatten arrays
    return lists.reduce((acc, cur) => {
      if (Array.isArray(cur)) {
        acc.push(...cur);
      }
      return acc;
    }, []);
  }, [eventsByDate]);

  const goToToday = () => {
    const today = new DateObject({ calendar: persian, locale: persian_fa });
    setValue(today);
    setClickedDate({
      year: today.year,
      month: { number: today.month.number, name: today.month.name },
      day: today.day,
    });
  };

  useEffect(() => {
    const today = value;
    setClickedDate({
      year: today.year,
      month: { number: today.month.number, name: today.month.name },
      day: today.day,
    });
  }, []);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("holidays")) || [];
    setHolidays(saved);
  }, []);

  const saveHoliday = (holidayObj) => {
    const updated = [...holidays, holidayObj];
    setHolidays(updated);
    localStorage.setItem("holidays", JSON.stringify(updated));

    setToastContent({
      title: "ثبت تعطیلات",
      message: "تعطیلات با موفقیت ثبت شد!",
    });
    setShowToast(true);
  };

  const removeHoliday = () => {
    if (!clickedDate) return;

    const clicked = {
      year: clickedDate.year,
      month: clickedDate.month?.number || clickedDate.month,
      day: clickedDate.day,
    };

    const exists = holidays.some(
      (h) =>
        h.year === clicked.year &&
        h.month === clicked.month &&
        h.day === clicked.day
    );

    if (!exists) return;
    const updated = holidays.filter(
      (h) =>
        !(
          h.year === clicked.year &&
          h.month === clicked.month &&
          h.day === clicked.day
        )
    );

    setHolidays(updated);
    localStorage.setItem("holidays", JSON.stringify(updated));
    setToastContent({
      title: "موفقیت",
      message: "تعطیلات با موفقیت حذف شد!",
    });
    setShowToast(true);
  };

  const saveEvent = (eventOrArray) => {
    console.log("saveEvent called with:", eventOrArray);
    const saveToFile = (updated) => {
      if (window.api && window.api.getUserDataPath) {
        return window.api
          .getUserDataPath()
          .then((userPath) => {
            const filePath = `${userPath}/events.json`;
            return window.api.writeFile(filePath, updated);
          })
          .catch((err) => {
            console.error("saveToFile error:", err);

            throw err;
          });
      } else {
        console.warn(
          "Electron API در دسترس نیست؛ رویدادها در state ذخیره شدند ولی فایل نوشته نشد."
        );
        return Promise.resolve(true);
      }
    };

    if (Array.isArray(eventOrArray)) {
      return new Promise((resolve, reject) => {
        setEventsByDate((prev = {}) => {
          const updated = { ...prev };
          for (const ev of eventOrArray) {
            const key = ev.dateKey;
            if (!updated[key]) updated[key] = [];
            updated[key].push(ev);
          }
          saveToFile(updated)
            .then(() => {
              setToastContent({
                title: "ثبت رویدادها",
                message: `${eventOrArray.length} رویداد ثبت شد`,
              });
              setShowToast(true);
              resolve(updated);
            })
            .catch((err) => {
              setToastContent({
                title: "خطا",
                message: "ذخیره‌سازی رویدادها با خطا مواجه شد",
                variant: "danger",
              });
              setShowToast(true);
              reject(err);
            });
          return updated;
        });
      });
    }

    const ev = eventOrArray;
    return new Promise((resolve, reject) => {
      setEventsByDate((prev = {}) => {
        const updated = { ...prev };
        const key = ev.dateKey;
        if (!updated[key]) updated[key] = [];

        // Duplicate/overlap check: same location, same Persian calendar day (dateKey),
        // and any overlapping time range (not just exact match)
        const hasDuplicate = updated[key].some((existing) => {
          if (existing.location !== ev.location) return false;

          const newStart = ev.startTime;
          const newEnd = ev.endTime;
          const existingStart = existing.startTime;
          const existingEnd = existing.endTime;

          // Times are stored as zero-padded \"HH:mm\" strings, so lexicographical
          // comparison is safe for ordering.
          const overlaps =
            newStart < existingEnd &&
            newEnd > existingStart;

          return overlaps;
        });

        if (hasDuplicate) {
          setToastContent({
            title: "خطا",
            message: "رویدادی با این مکان و بازه زمانی در این روز از قبل ثبت شده است",
            variant: "danger",
          });
          setShowToast(true);
          // Do NOT create a new event or touch the file
          resolve(prev);
          return prev;
        }

        updated[key].push(ev);
        saveToFile(updated)
          .then(() => {
            setToastContent({
              title: "ثبت رویداد",
              message: "رویداد ثبت شد",
            });
            setShowToast(true);
            resolve(updated);
          })
          .catch((err) => {
            setToastContent({
              title: "خطا",
              message: "ذخیره‌سازی رویداد با خطا مواجه شد",
              variant: "danger",
            });
            setShowToast(true);
            reject(err);
          });
        return updated;
      });
    });
  };

  const handleSaveEvent = async (eventOrArray, isEdit = false) => {
    console.log("handleSaveEvent called:", eventOrArray, isEdit);

    if (Array.isArray(eventOrArray)) {
      return saveEvent(eventOrArray);
    }

    const ev = eventOrArray;

    if (isEdit) {
      let updatedState = null;
      setEventsByDate((prev = {}) => {
        const updated = { ...prev };

        for (const k of Object.keys(updated)) {
          updated[k] = updated[k].filter((item) => item.id !== ev.id);
          if (updated[k].length === 0) delete updated[k];
        }

        const key = ev.dateKey;
        if (!updated[key]) updated[key] = [];
        const idx = updated[key].findIndex((item) => item.id === ev.id);
        if (idx !== -1) {
          updated[key][idx] = ev;
        } else {
          updated[key].push(ev);
        }

        updatedState = updated;
        return updated;
      });

      try {
        if (window.api && window.api.getUserDataPath) {
          const userPath = await window.api.getUserDataPath();
          const filePath = `${userPath}/events.json`;
          await window.api.writeFile(filePath, updatedState);
        }
        setToastContent({
          title: "ویرایش رویداد",
          message: "رویداد با موفقیت ویرایش شد",
        });
        setShowToast(true);
      } catch (err) {
        console.error("handleSaveEvent write error:", err);
        setToastContent({
          title: "خطا",
          message: "خطا در ذخیره‌سازی رویداد",
          variant: "danger",
        });
        setShowToast(true);
        throw err;
      }

      return updatedState;
    } else {
      return saveEvent(ev);
    }
  };

  useEffect(() => {
    if (!window.api || !window.api.getUserDataPath) {
      console.warn("Electron API در دسترس نیست؛ از مرورگر اجرا شده است.");
      return;
    }
    if (window.api && window.api.getUserDataPath) {
      window.api.getUserDataPath().then((userPath) => {
        const filePath = `${userPath}/events.json`;
        window.api.readFile(filePath).then((data) => {
          if (data) {
            try {
              const parsed = JSON.parse(data);
              if (typeof parsed === "object") {
                setEventsByDate(parsed);
              }
            } catch (err) {
              console.error("❌ فایل رویدادها خراب است:", err);
              setToastContent({
                title: "خطا",
                message: "فایل رویدادها قابل خواندن نیست!",
                variant: "danger",
              });
              setShowToast(true);
            }
          }
        });
      });
    }
  }, []);

  const clearAllEvents = () => {
    if (window.api && window.api.getUserDataPath) {
      window.api.getUserDataPath().then((userPath) => {
        const filePath = `${userPath}/events.json`;
        window.api.writeFile(filePath, {});
        window.location.reload();
      });
    } else {
      console.warn("Electron API در دسترس نیست؛ رویدادها پاک نشدند.");
    }
  };

  const deleteEventById = (eventId, dateKey) => {
    const updatedEvents = { ...eventsByDate };

    if (updatedEvents[dateKey]) {
      updatedEvents[dateKey] = updatedEvents[dateKey].filter(
        (ev) => ev.id !== eventId
      );
      if (updatedEvents[dateKey].length === 0) {
        delete updatedEvents[dateKey];
      }
    }

    setEventsByDate(updatedEvents);

    window.api.getUserDataPath().then((userPath) => {
      const filePath = `${userPath}/events.json`;
      window.api.writeFile(filePath, updatedEvents);
    });

    setToastContent({
      title: "حذف رویداد",
      message: "رویداد با موفقیت حذف شد!",
    });
    setShowToast(true);
  };

  return (
    <>
      <CustomHolidays
        show={showModal}
        handleClose={() => setShowModal(false)}
        onSave={saveHoliday}
        holidays={holidays}
        setToastContent={setToastContent}
        setShowToast={setShowToast}
      />
      <EventModal
        key={modalKey}
        show={showEventModal}
        handleClose={() => {
          setShowEventModal(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        selectedDate={clickedDate}
        officialHolidays={officialHolidays}
        customHolidays={holidays}
        editingEvent={editingEvent}
      />
      <EventDetailsModal
        show={showDetailsModal}
        handleClose={() => setShowDetailsModal(false)}
        event={selectedEvent}
        onDelete={deleteEventById}
        onEdit={(event) => {
          setEditingEvent(event);
          setShowDetailsModal(false);
          setShowEventModal(true);
        }}
      />
      <Toast
        show={showToast}
        onClose={() => setShowToast(false)}
        title={toastContent.title}
        message={toastContent.message}
        variant={toastContent.variant || "success"}
      />
      <ExportModal
        show={showExportModal}
        onHide={() => setShowExportModal(false)}
        events={allEvents}
        referenceDate={value}
        onExport={(filteredEvents, filters) => {
          if (!Array.isArray(filteredEvents) || filteredEvents.length === 0) {
            setToastContent({
              title: "خطا",
              message: "هیچ رویدادی مطابق فیلترهای انتخابی یافت نشد",
              variant: "danger",
            });
            setShowToast(true);
            return false;
          }

          const slugify = (input) =>
            input
              ? input
                  .toString()
                  .trim()
                  .replace(/\s+/g, "-")
                  .replace(/[^\w\-آ-ی]/g, "")
                  .toLowerCase()
              : "";

          const segments = ["events"];
          segments.push(filters.range || "all");

          if (filters?.textFields) {
            Object.entries(filters.textFields).forEach(([key, value]) => {
              if (value && value.trim()) {
                segments.push(`${key}-${slugify(value)}`);
              }
            });
          }

          const filename = `${segments.join("-")}.xlsx`;

          return exportEventsToExcel(
            filteredEvents,
            setToastContent,
            setShowToast,
            {
              filename,
            }
          );
        }}
      />
      <Searchbox
        show={showSearch}
        onHide={() => setShowSearch(false)}
        events={allEvents}
        onDelete={deleteEventById}
        onEdit={(event) => {
          setEditingEvent(event);
          setShowSearch(false);
          setShowEventModal(true);
        }}
      />

      <div
        className="container-flouid m-3"
        style={{ fontFamily: "shabnam", fontSize: "13.8px" }}
      >
        <div className="row">
          <div className="col-md-6" style={{ height: "95vh" }}>
            <div
              className="col-12 mb-sm-2 rounded-3 p-2"
              style={{ height: "95vh", backgroundColor: "#fff" }}
            >
              {clickedDate && (
                <Events
                  selectedDate={clickedDate}
                  eventsByDate={eventsByDate}
                  onShowDetails={(event) => {
                    setSelectedEvent(event);
                    setShowDetailsModal(true);
                  }}
                />
              )}
            </div>
          </div>
          <div className="col-md-6 h-100 " style={{ height: "79vh" }}>
            <div className="col-12 h-100 bg-white rounded">
              <div
                className="calendar-wrapper col-12 w-100 "
                style={{ height: "73vh" }}
              >
                <Calendar
                  value={value}
                  onChange={setValue}
                  weekDays={weekDays}
                  plugins={[weekends([6])]}
                  calendar={persian}
                  locale={persian_fa}
                  className="custom-calendar"
                  showOtherDays
                  monthYearSeparator=" "
                  renderButton={<CustomButton />}
                  onFocusedDateChange={(dateClicked) => {
                    setClickedDate(dateClicked);
                  }}
                  mapDays={({ date }) => {
                    const offholiday = officialHolidays.find(
                      (h) =>
                        h.year === date.year &&
                        h.month === date.month.number &&
                        h.day === date.day
                    );

                    const cusholiday = holidays.find(
                      (h) =>
                        h.year === date.year &&
                        h.month === date.month.number &&
                        h.day === date.day
                    );

                    if (offholiday || cusholiday) {
                      return {
                        className: "holiday",
                        title: offholiday ? offholiday.title : cusholiday.title,
                      };
                    }
                  }}
                />
              </div>
              <div className="col-12 d-flex justify-content-end">
                <button
                  className="btn btn-primary rounded-circle p-2 d-inline-flex mb-3 me-4 me-md-4 BTN1"
                  onClick={goToToday}
                  type="button"
                >
                  <TiArrowForward size={30} />
                </button>
              </div>
            </div>

            <div className="col-12 mt-3">
              <div className="col-12 d-inline-flex mb-2 pe-3">
                <div className="col-4 me-2">
                  <button
                    type="button"
                    className="btn w-100 btn-outline-secendry d-inline-flex BTN"
                    onClick={() => {
                      setEditingEvent(null);
                      setShowEventModal(true);
                    }}
                  >
                    <FiCalendar size={18} />
                    <span className="ps-1">رویداد ها</span>
                  </button>
                </div>
                <div className="col-4 me-2">
                  <button
                    type="button"
                    className="btn w-100 btn-outline-secendry d-inline-flex BTN"
                    onClick={() => {
                      setModalKey(Date.now());
                      setShowModal(true);
                    }}
                  >
                    <TbCalendarPlus size={18} />
                    <span className="ps-1">تعطیلات</span>
                  </button>
                </div>
                <div className="col-4 ">
                  <button
                    type="button"
                    className="btn w-100 btn-outline-secendry d-inline-flex BTN"
                    onClick={removeHoliday}
                  >
                    <TbCalendarX size={18} />
                    <span className="ps-1">حذف تعطیلات</span>
                  </button>
                </div>
              </div>
              <div className="col-12 d-inline-flex pe-3">
                <div className="col-4 me-2">
                  <button
                    type="button"
                    className="btn w-100 btn-outline-secendry d-inline-flex BTN"
                    onClick={() => setShowSearch(true)}
                  >
                    <MdOutlineSearch size={18} /> 
                    <span className="ps-1">جست و جو</span>
                  </button>
                </div>
                <div className="col-4 me-2">
                  <button
                    type="button"
                    className="btn w-100 btn-outline-secendry d-inline-flex BTN"
                    onClick={() => {
                      if (Object.keys(eventsByDate).length === 0) {
                        setToastContent({
                          title: "خطا",
                          message: "هیچ رویدادی برای حذف وجود ندارد",
                          variant: "danger",
                        });
                        setShowToast(true);
                        return;
                      }
                      setShowConfirm(true);
                    }}
                  >
                    <FiTrash2 size={18} />
                    <span className="ps-1" style={{ fontSize: "13.15px" }}>
                      حذف کامل رویدادها
                    </span>
                  </button>
                </div>
                <ConfirmModal
                  show={showConfirm}
                  title="حذف رویداد"
                  message="آیا مطمئن هستید که می‌خواهید کل رویدادها را حذف کنید؟"
                  onConfirm={() => {
                    clearAllEvents();
                  }}
                  onCancel={() => setShowConfirm(false)}
                />
                <div className="col-4 ">
                  <button
                    type="button"
                    className="btn w-100 btn-outline-secendry d-inline-flex BTN"
                    onClick={() => setShowExportModal(true)}
                  >
                    <BiExport size={18} />
                    <span className="ps-1">خروجی</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default App;
