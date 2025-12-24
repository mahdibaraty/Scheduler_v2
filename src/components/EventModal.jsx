import React, { useState, useEffect } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import ConfirmModal from "./ConfirmModal";
import {
  EVENT_TITLE_OPTIONS,
  LOCATION_OPTIONS,
  USER_ROLE_OPTIONS,
} from "../constants/eventOptions";

const ENGLISH_WEEKDAY_INDEX = {
  saturday: 0,
  sunday: 1,
  monday: 2,
  tuesday: 3,
  wednesday: 4,
  thursday: 5,
  friday: 6,
};

const PERSIAN_WEEKDAY_INDEX = {
  "شنبه": 0,
  "یکشنبه": 1,
  "دوشنبه": 2,
  "سهشنبه": 3,
  "چهارشنبه": 4,
  "پنجشنبه": 5,
  "جمعه": 6,
};

const SPECIAL_PATTERN_TOKENS = new Set(["odd", "even"]);

const toPersianDateObject = (input) => {
  if (!input) return null;

  if (input instanceof DateObject) {
    return new DateObject(input);
  }

  if (input instanceof Date) {
    return new DateObject({
      date: input,
      calendar: persian,
      locale: persian_fa,
    });
  }

  if (typeof input === "string") {
    const parsed = new Date(input);
    if (!Number.isNaN(parsed.valueOf())) {
      return new DateObject({
        date: parsed,
        calendar: persian,
        locale: persian_fa,
      });
    }
    return null;
  }

  if (typeof input === "object") {
    const year = input.year ?? input?.date?.year;
    const rawMonth =
      input.month?.number ?? input.month ?? input.monthNumber ?? input?.date?.month;
    const day = input.day ?? input?.date?.day;

    if (year && rawMonth && day) {
      return new DateObject({
        calendar: persian,
        locale: persian_fa,
        year,
        month: rawMonth,
        day,
      });
    }
  }

  return null;
};

const persianDateKey = (dateObj) => {
  if (!dateObj) return "";
  const monthNumber = dateObj.month?.number ?? dateObj.month;
  return `${dateObj.year}-${monthNumber}-${dateObj.day}`;
};


export const generateRecurringEventsHelper = ({
  baseEvent,
  sessionsCount,
  repeatPattern,
  isHolidayFn,
  normalizeFn,
}) => {
  const events = [];
  sessionsCount = parseInt(sessionsCount, 10);
  if (!sessionsCount || sessionsCount <= 0) return events;

  const patterns = Array.isArray(repeatPattern)
    ? repeatPattern.filter(Boolean)
    : repeatPattern
      ? [repeatPattern]
      : [];

  if (patterns.length === 0) return events;

  let start;
  try {
    const monthNumber =
      baseEvent?.date?.month?.number ?? baseEvent?.date?.month ?? 1;
    start = new DateObject({
      calendar: persian,
      locale: persian_fa,
      year: baseEvent.date.year,
      month: monthNumber,
      day: baseEvent.date.day,
    });
  } catch (err) {
    console.error("Invalid selectedDate for recurring generation:", err);
    return events;
  }

  const normalizeLocal = typeof normalizeFn === "function" ? normalizeFn : (s) => s ?? "";
  const isHolidayCheck = typeof isHolidayFn === "function" ? isHolidayFn : () => false;

  const pushEventFromDateObj = (dateObj, idx) => {
    const evDate = new DateObject(dateObj);
    events.push({
      ...baseEvent,
      id: Date.now() + idx,
      date: {
        year: evDate.year,
        month: { number: evDate.month.number, name: evDate.month.name },
        day: evDate.day,
      },
      dateKey: `${evDate.year}-${evDate.month.number}-${evDate.day}`,
    });
  };

  const WEEKDAY_KEYS = new Set(["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday"]);
  const persianWeekdayMap = {
    saturday: "شنبه",
    sunday: "یکشنبه",
    monday: "دوشنبه",
    tuesday: "سه‌شنبه",
    wednesday: "چهارشنبه",
    thursday: "پنج‌شنبه",
  };

  // Weekday-based parity mapping: Saturday/Monday/Wednesday = even, Sunday/Tuesday/Thursday = odd
  const WEEKDAY_PARITY = {
    saturday: "even",
    sunday: "odd",
    monday: "even",
    tuesday: "odd",
    wednesday: "even",
    thursday: "odd",
  };

  // Reverse mapping: Persian weekday name -> English key
  const persianToEnglishWeekday = {};
  Object.entries(persianWeekdayMap).forEach(([engKey, persianName]) => {
    persianToEnglishWeekday[normalizeLocal(persianName)] = engKey;
  });

  const weekdayPatterns = patterns.filter((p) => WEEKDAY_KEYS.has(p));
  const acceptedWeekdayNames = new Set(
    weekdayPatterns.map((p) => normalizeLocal(persianWeekdayMap[p])).filter(Boolean)
  );

  const wantsOdd = patterns.includes("odd");
  const wantsEven = patterns.includes("even");

  const requiresWeekday = acceptedWeekdayNames.size > 0;
  const requiresParity = wantsOdd || wantsEven;

  const seenKeys = new Set();
  let cursor = new DateObject(start);
  let iterations = 0;
  const maxIterations = sessionsCount * 60 + 1000;

  while (events.length < sessionsCount && iterations < maxIterations) {
    const weekdayName = cursor.weekDay && cursor.weekDay.name ? normalizeLocal(cursor.weekDay.name) : "";
    const weekdayKey = persianToEnglishWeekday[weekdayName];
    const currentParity = weekdayKey ? WEEKDAY_PARITY[weekdayKey] : null;

    // Explicitly exclude Friday (جمعه) - it's not in WEEKDAY_PARITY mapping
    const isFriday = cursor.weekDay && cursor.weekDay.index === 6;
    if (isFriday) {
      cursor = new DateObject(cursor).add(1, "day");
      iterations++;
      continue;
    }

    const weekdayMatches = !requiresWeekday || acceptedWeekdayNames.has(weekdayName);
    const parityMatches =
      !requiresParity ||
      (wantsOdd && wantsEven) ||
      (currentParity === "odd" && wantsOdd) ||
      (currentParity === "even" && wantsEven);

    if (weekdayMatches && parityMatches && !isHolidayCheck(cursor)) {
      const key = persianDateKey(cursor);
      if (!seenKeys.has(key)) {
        pushEventFromDateObj(cursor, events.length);
        seenKeys.add(key);
      }
    }

    cursor = new DateObject(cursor).add(1, "day"); // <- مهم: مقدار برگشتی را به cursor اختصاص داده‌ایم
    iterations++;
  }

  if (events.length < sessionsCount) {
    console.warn("generateRecurringEvents: safety limit reached before producing all sessions");
  }

  return events.slice(0, sessionsCount);
};


function EventModal({
  show,
  handleClose,
  onSave,
  selectedDate,
  officialHolidays = [],
  customHolidays = [],
  editingEvent = null,
}) {
  const [title, setTitle] = useState("");
  const [eventTitle, seteventTitle] = useState("");
  const [location, setLocation] = useState("");
  const [teacher, setTeacher] = useState("");
  const [userRole, setUserRole] = useState("");
  const [classTime, setClassTime] = useState({ start: "", end: "" });
  const [tuition, seTuition] = useState("");
  const [description, setDescription] = useState("");
  const [peapleNumber, setPeapleNumber] = useState("");
  const [school, setSchool] = useState("");
  const [manager, setManager] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [sessions, setSessions] = useState("");
  const [repeatPattern, setRepeatPattern] = useState([]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isOpenVisit, setIsOpenVisit] = useState(false);
  const [isOpenEvent, setIsOpenEvent] = useState(false);

  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (editingEvent) {
      setTitle(editingEvent.title || "");
      seteventTitle(editingEvent.eventTitle || "");
      setIsOpenVisit(editingEvent.eventTitle === "بازدید علمی");
      setLocation(editingEvent.location || "پژوهشسرا");
      setTeacher(editingEvent.teacher || "");
      setUserRole(editingEvent.userRole || "");
      setClassTime({
        start: editingEvent.startTime || "",
        end: editingEvent.endTime || "",
      });
      seTuition(editingEvent.tuition || "");
      setDescription(editingEvent.description || "");
      setPeapleNumber(editingEvent.peapleNumber || "");
      setSchool(editingEvent.school || "");
      setManager(editingEvent.manager || "");
      setPhoneNumber(editingEvent.phoneNumber || "");
      setSessions("");
      setRepeatPattern([]);
    } else {
      clearForm();
    }
  }, [editingEvent, show]);

  const validateTimes = (start, end) => {
    if (!start || !end) return "";
    if (end <= start) {
      return "زمان پایان باید بزرگتر از زمان شروع باشد";
    }
    return "";
  };

  const clearForm = () => {
    setTitle("");
    seteventTitle("");
    setLocation("");
    setTeacher("");
    setUserRole("");
    setClassTime({ start: "", end: "" });
    seTuition("");
    setDescription("");
    setPeapleNumber("");
    setSchool("");
    setManager("");
    setPhoneNumber("");
    setSessions("");
    setRepeatPattern([]);
    setError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const newTime = { ...classTime, [name]: value };
    setClassTime(newTime);

    const err = validateTimes(newTime.start, newTime.end);
    setError(err);
  };

  const normalize = (s) =>
    s ? s.replace(/\u200c/g, "").replace(/\s+/g, "") : "";

  const WEEKDAYS = [
    { value: "saturday", label: "شنبه" },
    { value: "sunday", label: "یک‌شنبه" },
    { value: "monday", label: "دوشنبه" },
    { value: "tuesday", label: "سه‌شنبه" },
    { value: "wednesday", label: "چهارشنبه" },
    { value: "thursday", label: "پنج‌شنبه" },
  ];

  const toggleWeekday = (dayValue) => {
    setRepeatPattern((prev) => {
      if (prev.includes(dayValue)) {
        return prev.filter((d) => d !== dayValue);
      } else {
        return [...prev, dayValue];
      }
    });
  };

  const toggleSpecialPattern = (pattern) => {
    setRepeatPattern((prev) => {
      if (prev.includes(pattern)) {
        return prev.filter((d) => d !== pattern);
      } else {
        // Remove other special patterns if selecting this one
        const filtered = prev.filter((d) => d !== "odd" && d !== "even");
        return [...filtered, pattern];
      }
    });
  };

  const isHoliday = (dateObj) => {
    if (!dateObj) return false;
    const y = dateObj.year;
    const m = dateObj.month?.number ?? dateObj.month;
    const d = dateObj.day;

    if (
      Array.isArray(officialHolidays) &&
      officialHolidays.some((h) => {
        const hm = h.month?.number ?? h.month;
        return h.year === y && hm === m && h.day === d;
      })
    ) {
      return true;
    }

    if (
      Array.isArray(customHolidays) &&
      customHolidays.some((h) => {
        const hm = h.month?.number ?? h.month;
        return h.year === y && hm === m && h.day === d;
      })
    ) {
      return true;
    }

    if (dateObj.weekDay && dateObj.weekDay.index === 6) return true;

    return false;
  };

  const toWeekdayIndex = (token) => {
    if (typeof token !== "string") return -1;

    const lower = token.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(ENGLISH_WEEKDAY_INDEX, lower)) {
      return ENGLISH_WEEKDAY_INDEX[lower];
    }

    const normalizedName = normalize(token);
    if (!normalizedName) return -1;

    const persianIndex = PERSIAN_WEEKDAY_INDEX[normalizedName];
    return typeof persianIndex === "number" ? persianIndex : -1;
  };

  const generateRepeatedEvents = ({
    startDate,
    repeatCount,
    repeatPattern = [],
    holidays = [],
    repeatMode = "custom",
    holidayChecker,
  }) => {
    const initialDate = toPersianDateObject(startDate);
    if (!initialDate || !repeatCount || repeatCount <= 0) return [];

    const normalizedPattern = Array.isArray(repeatPattern)
      ? repeatPattern.filter(Boolean)
      : repeatPattern
        ? [repeatPattern]
        : [];

    let activeMode = repeatMode;
    if (activeMode === "custom") {
      if (normalizedPattern.includes("odd") && normalizedPattern.includes("even")) {
        activeMode = "custom";
      } else if (normalizedPattern.includes("odd")) {
        activeMode = "odd";
      } else if (normalizedPattern.includes("even")) {
        activeMode = "even";
      }
    }

    const weekdayIndices = new Set(
      normalizedPattern
        .filter((token) => token && !SPECIAL_PATTERN_TOKENS.has(token))
        .map((token) => toWeekdayIndex(token))
        .filter((idx) => idx >= 0 && idx !== 6)
    );

    if (activeMode === "custom" && weekdayIndices.size === 0) {
      return [];
    }

    const extraHolidayKeys = new Set(
      (Array.isArray(holidays) ? holidays : [])
        .map((holiday) => toPersianDateObject(holiday))
        .filter(Boolean)
        .map((holidayDate) => persianDateKey(holidayDate))
    );

    const isHolidayDate = (dateObj) => {
      if (typeof holidayChecker === "function" && holidayChecker(dateObj)) return true;
      return extraHolidayKeys.has(persianDateKey(dateObj));
    };

    const matchesWeekday = (dateObj) => {
      if (weekdayIndices.size === 0) {
        return activeMode !== "custom";
      }
      return weekdayIndices.has(dateObj.weekDay?.index ?? -1);
    };

    const matchesParity = (dateObj) => {
      if (activeMode === "even") return dateObj.day % 2 === 0;
      if (activeMode === "odd") return dateObj.day % 2 === 1;
      return true;
    };

    const results = [];
    const seenKeys = new Set();
    let cursor = new DateObject(initialDate);
    let iterations = 0;
    const maxIterations = repeatCount * 400;

    while (results.length < repeatCount && iterations < maxIterations) {
      if (!isHolidayDate(cursor) && matchesWeekday(cursor) && matchesParity(cursor)) {
        const key = persianDateKey(cursor);
        if (!seenKeys.has(key)) {
          results.push(new DateObject(cursor));
          seenKeys.add(key);
        }
      }

      cursor = new DateObject(cursor).add(1, "day");
      iterations++;
    }

    return results.slice(0, repeatCount);
  };

  const generateRecurringEvents = (baseEvent, sessionsCount, repeatPattern) => {
    return generateRecurringEventsHelper({
      baseEvent,
      sessionsCount,
      repeatPattern,
      isHolidayFn: isHoliday,
      normalizeFn: normalize,
    });
  };

  const handleSubmit = async () => {
    setError("");
    setIsSubmitting(true);
    try {
      const err = validateTimes(classTime.start, classTime.end);
      if (err || !title || !location) {
        setError(err || "عنوان فعالیت، مکان برگزاری و زمان الزامی است");
        setIsSubmitting(false);
        return;
      }

      if (!editingEvent && (!selectedDate || !selectedDate.year)) {
        setError("تاریخ انتخاب نشده است");
        setIsSubmitting(false);
        return;
      }

      const combinedTimeRange = `${classTime.start} الی ${classTime.end}`;

      const baseEvent = {
        id: editingEvent ? editingEvent.id : Date.now(),
        title: title.trim(),
        eventTitle: eventTitle.trim(),
        location: location.trim(),
        teacher: teacher.trim(),
        userRole: userRole.trim(),
        tuition: tuition.trim(),
        timeRange: combinedTimeRange.trim(),
        description: description.trim(),
        peapleNumber: peapleNumber.trim(),
        school: school.trim(),
        manager: manager.trim(),
        phoneNumber: phoneNumber.trim(),
        startTime: classTime.start,
        endTime: classTime.end,
        date: editingEvent
          ? editingEvent.date
          : {
            year: selectedDate.year,
            month: selectedDate.month?.number ?? selectedDate.month,
            day: selectedDate.day,
          },
        dateKey: editingEvent
          ? editingEvent.dateKey
          : `${selectedDate.year}-${selectedDate.month?.number ?? selectedDate.month
          }-${selectedDate.day}`,
      };

      if (!editingEvent && sessions && Array.isArray(repeatPattern) && repeatPattern.length > 0) {
        const targetCount = parseInt(sessions, 10);
        const generated = generateRecurringEvents(
          baseEvent,
          targetCount,
          repeatPattern
        );
        if (!generated || generated.length < targetCount) {
          setError("تعداد جلسات تولید شده کمتر از مقدار درخواستی است");
          setIsSubmitting(false);
          return;
        }
        onSave(generated.slice(0, targetCount), false);
      } else {
        onSave(baseEvent, !!editingEvent);
      }

      clearForm();
      handleClose();
    } catch (e) {
      console.error("handleSubmit error:", e);
      setError("خطا در ذخیره‌سازی رویداد");
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (isOpenVisit) {
      seteventTitle("بازدید علمی");
      setLocation("پژوهشسرا");
    }
  }, [isOpenVisit]);

  return (
    <Modal
      // className="custom-modal"
      show={show}
      onHide={() => {
        clearForm();
        handleClose();
        setIsOpenVisit(false);
        setIsOpenEvent(false);
      }}
      centered
    >
      <Modal.Header className="border-0" closeButton>
      </Modal.Header>
      <Modal.Body>
        <Form>
          <Form.Group className="d-flex gap-2 me-1 mt-0">
            <div className="col-6">
              <Form.Label className="Trans">
                {isOpenVisit ? "عنوان بازدید" : "عنوان فعالیت"}
              </Form.Label>
              <div className="d-flex">
                {isOpenVisit ? (
                  <div
                    className={`form-control w-50 IN1 selected`}
                    style={{
                      width: "36%",
                      backgroundColor: "#fff",
                      cursor: "default",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid #ced4da",
                      borderRadius: "0.375rem",
                      color: "#212529",
                    }}
                  >
                    بازدید علمی
                  </div>
                ) : (
                  <Form.Select
                    className={`form-select text-start w-50 IN1  ${eventTitle !== "" ? "selected" : ""
                      }`}
                    style={{ width: "36%" }}
                    required
                    value={eventTitle}
                    onChange={(e) => seteventTitle(e.target.value)}
                  >
                    <option value=""></option>
                    {EVENT_TITLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Form.Select>
                )}

                <Form.Control
                  className="IN2"
                  style={{ width: "64%" }}
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
            </div>
            <div className="col-6">
              <Form.Label className="Trans">مکان برگزاری</Form.Label>
              {isOpenVisit ? (
                <div
                  className={`form-control selected`}
                  style={{
                    backgroundColor: "#fff",
                    cursor: "default",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid #ced4da",
                    borderRadius: "0.375rem",
                    color: "#212529",
                  }}
                >
                  پژوهشسرا
                </div>
              ) : (
                <Form.Select
                  className="form-select text-start"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                >
                  <option value=""></option>
                  {LOCATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Form.Select>
              )}
            </div>
          </Form.Group>
          <Form.Group className="d-flex gap-2 me-1 mt-0">
            <div className="col-6">
              <Form.Label className="Trans">
                {isOpenVisit ? "مربی همراه" : "مدرس"}
              </Form.Label>
              <Form.Control
                type="text"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
              />
            </div>
            <div className="col-6">
              <Form.Label className="Trans">مخاطب</Form.Label>
              <Form.Select
                className="form-select text-start"
                required
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
              >
                <option value="" disabled hidden></option>
                {USER_ROLE_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    className="text-center"
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </Form.Select>
            </div>
          </Form.Group>
          <div style={{ marginTop: "1rem" }}>
            <div
              onClick={() => {
                if (!isOpenVisit) {
                  setShowConfirm(true);
                } else {
                  setIsOpenVisit(false);
                }
              }}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                cursor: "pointer",
                fontSize: "90%",
                fontWeight: "600",
              }}
            >
              <span>بازدید علمی</span>
              {isOpenVisit ? (
                <IoIosArrowUp size={20} />
              ) : (
                <IoIosArrowDown size={20} />
              )}
            </div>
            {isOpenVisit && (
              <>
                <Form.Group className="d-flex gap-2 me-1 ">
                  <div className="col-6">
                    <Form.Label className="Trans">تعداد نفرات</Form.Label>
                    <Form.Control
                      className="text-center"
                      type="number"
                      min="1"
                      value={peapleNumber}
                      onChange={(e) => setPeapleNumber(e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <Form.Label className="Trans">مرکز آموزشی</Form.Label>
                    <Form.Control
                      type="text"
                      value={school}
                      onChange={(e) => setSchool(e.target.value)}
                    />
                  </div>
                </Form.Group>
                <Form.Group className="d-flex gap-2 me-1 ">
                  <div className="col-6">
                    <Form.Label className="Trans">مدریت مرکز آموزشی</Form.Label>
                    <Form.Control
                      type="text"
                      value={manager}
                      onChange={(e) => setManager(e.target.value)}
                    />
                  </div>
                  <div className="col-6">
                    <Form.Label className="Trans">تلفن همراه</Form.Label>
                    <Form.Control
                      className="text-center no-spinner"
                      type="number"
                      min="1"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                    />
                  </div>
                </Form.Group>
              </>
            )}

            {showConfirm && (
              <ConfirmModal
                show={showConfirm}
                title="حذف رویداد"
                message="آیا مطمئن هستید که می‌خواهید حالت فرم را به بازدید علمی تغییر بدهید؟"
                onConfirm={() => {
                  setIsOpenVisit(true);
                  setShowConfirm(false);
                }}
                onCancel={() => setShowConfirm(false)}
              />
            )}
          </div>
          <Form.Group className=" d-flex gap-3 me-4 mt-0">
            <div className="col-7 d-flex gap-2 me-1 mt-0">
              <div className="col-6">
                <Form.Label className="Trans">ساعت شروع</Form.Label>
                <input
                  type="time"
                  value={classTime.start}
                  onChange={handleChange}
                  className="form-control"
                  name="start"
                />
              </div>
              <div className="col-6">
                <Form.Label className="Trans">ساعت پایان</Form.Label>
                <input
                  type="time"
                  value={classTime.end}
                  onChange={handleChange}
                  className="form-control"
                  name="end"
                />
              </div>
            </div>
            <div className="col-5 d-flex gap-2 me-1 mt-0">
              <div className="col-12">
                <Form.Label className="Trans">
                  {isOpenVisit ? "هزینه دریافتی" : "شهریه"}
                </Form.Label>
                <div className="d-flex justify-content-center align-items-center">
                  <Form.Control
                    className="text-center"
                    type="text"
                    inputMode="numeric"
                    value={tuition}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/[^0-9]/g, "");
                      seTuition(raw);
                    }}
                    onBlur={() => {
                      if (tuition) {
                        seTuition(parseInt(tuition, 10).toString());
                      }
                    }}
                  />
                  <span className="ms-2">تومان</span>
                </div>
              </div>
            </div>
          </Form.Group>
          {error && (
            <span className="text-danger small d-block mt-2">{error}</span>
          )}

          {!editingEvent && (
            <div style={{ marginTop: "1rem" }}>
              <div
                onClick={() => setIsOpenEvent((prev) => !prev)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  cursor: "pointer",
                  fontSize: "90%",
                  fontWeight: "600",
                }}
              >
                <span>رویداد دوره‌ای</span>
                {isOpenEvent ? (
                  <IoIosArrowUp size={20} />
                ) : (
                  <IoIosArrowDown size={20} />
                )}
              </div>
              {isOpenEvent && (
                <>
                  <Form.Group className="d-flex gap-2 me-1 mt-3">
                    <div className="col-6">
                      <Form.Label className="Trans">تعداد جلسات</Form.Label>
                      <Form.Control
                        className="text-center"
                        type="number"
                        min="1"
                        value={sessions}
                        onChange={(e) => setSessions(e.target.value)}
                      />
                    </div>
                  </Form.Group>
                  <Form.Group className="">
                    <Form.Label className="Trans">تکرار در روزهای:</Form.Label>
                    <div
                      className="btn-group w-100 "
                      role="group"
                      aria-label="Repeat days"
                      style={{ marginTop: "0.5rem" }}
                    >
                      {[
                        ...WEEKDAYS.filter((d) => d.value !== "جمعه"),
                        { label: "روز فرد", value: "odd" },
                        { label: "روز زوج", value: "even" },
                      ].map((day, index, arr) => {
                        const isActive = repeatPattern.includes(day.value);
                        const isFirst = index === 0;
                        const isLast = index === arr.length - 1;
                        return (
                          <button
                            key={day.value}
                            type="button"
                            className="btn"
                            onClick={() => toggleWeekday(day.value)}
                            style={{
                              flex: "1",
                              padding: "7px",
                              fontSize: "13px",
                              fontWeight: 500,
                              borderTop: "1px solid #000",
                              borderBottom: "1px solid #000",
                              borderLeft: isFirst ? "1px solid #000" : "none",
                              borderRight: "1px solid #000",
                              borderRadius: isFirst
                                ? "0 6px 6px 0"
                                : isLast
                                  ? "6px 0 0 6px"
                                  : "0",
                              backgroundColor: isActive ? "#000" : "#fff",
                              color: isActive ? "#fff" : "#000",
                              cursor: "pointer",
                              transition: "background-color 0.2s ease",
                              fontFamily: "inherit",
                            }}
                            onMouseEnter={(e) => {
                              if (!isActive) e.target.style.backgroundColor = "#f5f5f5";
                            }}
                            onMouseLeave={(e) => {
                              if (!isActive) e.target.style.backgroundColor = "#fff";
                            }}
                          >
                            {day.label}
                          </button>
                        );
                      })}
                    </div>
                  </Form.Group>
                </>
              )}
            </div>
          )}
          <Form.Group className="-3">
            <Form.Label className="Trans">توضیحات تکمیلی</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer className="border-0">
        <Button
          className="btn btn-primary w-100 BTN2"
          onClick={handleSubmit}
          disabled={!!error || isSubmitting}
        >
          {isSubmitting
            ? "در حال ذخیره..."
            : editingEvent
              ? "ذخیره تغییرات"
              : "تایید"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default EventModal;
