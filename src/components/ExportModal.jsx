import React, { useEffect, useMemo, useState } from "react";
import { Modal, Button, Form } from "react-bootstrap";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";
import "../css/classes.css";
import {
  EVENT_TITLE_OPTIONS,
  LOCATION_OPTIONS,
  USER_ROLE_OPTIONS,
} from "../constants/eventOptions";

const RANGE_OPTIONS = [
  { value: "all", label: "کل رویدادها" },
  { value: "day", label: "روز انتخابی" },
  { value: "week", label: "هفته جاری" },
  { value: "month", label: "ماه جاری" },
  { value: "year", label: "سال جاری" },
];

const FILTER_KEYS = [
  "eventTitle",
  "title",
  "location",
  "teacher",
  "userRole",
  "description",
];

const toNumber = (value) => {
  const num = Number(value);
  return Number.isNaN(num) ? undefined : num;
};

const buildDateObject = (event) => {
  if (!event) return null;

  const year =
    toNumber(event?.date?.year) ??
    toNumber(event?.dateKey?.split?.("-")?.[0]);
  const rawMonth =
    toNumber(event?.date?.month?.number) ??
    toNumber(event?.date?.month) ??
    toNumber(event?.dateKey?.split?.("-")?.[1]);
  const day =
    toNumber(event?.date?.day) ??
    toNumber(event?.dateKey?.split?.("-")?.[2]);

  if (!year || !rawMonth || !day) return null;

  try {
    return new DateObject({
      calendar: persian,
      locale: persian_fa,
      year,
      month: rawMonth,
      day,
    });
  } catch (err) {
    console.warn("Unable to build DateObject for event:", event, err);
    return null;
  }
};

const buildReferenceDate = (referenceDate) => {
  if (referenceDate instanceof DateObject) {
    return new DateObject(referenceDate);
  }

  if (referenceDate?.year && referenceDate?.day) {
    const monthValue =
      referenceDate?.month?.number ?? referenceDate?.month ?? undefined;
    if (monthValue) {
      try {
        return new DateObject({
          calendar: persian,
          locale: persian_fa,
          year: referenceDate.year,
          month: monthValue,
          day: referenceDate.day,
        });
      } catch (err) {
        console.warn("Unable to construct reference DateObject:", err);
      }
    }
  }

  return new DateObject({ calendar: persian, locale: persian_fa });
};

const useReferenceRanges = (referenceDate) => {
  const dependencyKey = (() => {
    if (!referenceDate) return "none";
    if (referenceDate instanceof DateObject) {
      return `${referenceDate.year}-${referenceDate.month.number}-${referenceDate.day}`;
    }
    const monthValue =
      referenceDate?.month?.number ?? referenceDate?.month ?? "";
    return `${referenceDate?.year}-${monthValue}-${referenceDate?.day}`;
  })();

  return useMemo(() => {
    const base = buildReferenceDate(referenceDate);
    const startOfWeek = new DateObject(base).subtract(
      base.weekDay?.index ?? 0,
      "day"
    );
    const endOfWeek = new DateObject(startOfWeek).add(6, "day");

    return {
      baseDate: base,
      week: {
        start: startOfWeek.toDate().getTime(),
        end: endOfWeek.toDate().getTime(),
      },
    };
  }, [referenceDate, dependencyKey]);
};

const filterEventsByRange = (events, range, ranges) => {
  if (!Array.isArray(events) || events.length === 0) return [];
  if (range === "all") return events;

  return events.filter((event) => {
    const eventDate = buildDateObject(event);
    if (!eventDate) return false;

    if (range === "day") {
      return (
        eventDate.year === ranges.baseDate.year &&
        eventDate.month.number === ranges.baseDate.month.number &&
        eventDate.day === ranges.baseDate.day
      );
    }

    if (range === "week") {
      const time = eventDate.toDate().getTime();
      return time >= ranges.week.start && time <= ranges.week.end;
    }

    if (range === "month") {
      return (
        eventDate.year === ranges.baseDate.year &&
        eventDate.month.number === ranges.baseDate.month.number
      );
    }

    if (range === "year") {
      return eventDate.year === ranges.baseDate.year;
    }

    return true;
  });
};

const includesNeedle = (haystack, needle) => {
  if (!needle) return true;
  const normalizedHaystack = (haystack ?? "").toString().toLowerCase();
  return normalizedHaystack.includes(needle);
};

const applyAdditionalFilters = (events, filters) => {
  if (!Array.isArray(events) || events.length === 0) return [];

  const needles = Object.entries(filters.textFields || {}).reduce(
    (acc, [key, value]) => {
      if (value && value.trim()) {
        acc[key] = value.trim().toLowerCase();
      }
      return acc;
    },
    {}
  );

  if (Object.keys(needles).length === 0) {
    return events;
  }

  return events.filter((event) => {
    return Object.entries(needles).every(([fieldKey, needle]) => {
      if (fieldKey === "title") {
        return includesNeedle(event?.title, needle);
      }
      return includesNeedle(event?.[fieldKey], needle);
    });
  });
};

const applyAllFilters = (events, filters, ranges) => {
  const ranged = filterEventsByRange(events, filters.range, ranges);
  return applyAdditionalFilters(ranged, filters);
};

function ExportModal({
  show,
  onHide,
  events = [],
  onExport,
  referenceDate = null,
}) {
  const [selectedRange, setSelectedRange] = useState("all");
  const [isExporting, setIsExporting] = useState(false);
  const [textFilters, setTextFilters] = useState(() =>
    FILTER_KEYS.reduce(
      (acc, key) => ({
        ...acc,
        [key]: "",
      }),
      {}
    )
  );
  const ranges = useReferenceRanges(referenceDate);

  useEffect(() => {
    if (show) {
      setSelectedRange("all");
      setIsExporting(false);
      setTextFilters(
        FILTER_KEYS.reduce(
          (acc, key) => ({
            ...acc,
            [key]: "",
          }),
          {}
        )
      );
    }
  }, [show]);

  const handleChange = (key, value) => {
    setTextFilters((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleExportClick = async () => {
    const filters = {
      range: selectedRange,
      textFields: textFilters,
    };
    const filtered = applyAllFilters(events, filters, ranges);
    if (typeof onExport === "function") {
      setIsExporting(true);
      try {
        const result = await onExport(filtered, filters);
        if (result) {
          onHide();
        }
      } catch (error) {
        console.error("Export failed:", error);
      } finally {
        setIsExporting(false);
      }
      return;
    }
    onHide();
  };

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton className="border-0">
      </Modal.Header>

      <Modal.Body className="border-0 pt-0">
        {events.length === 0 ? (
          <div className="py-3 text-center text-muted">
            هیچ رویدادی برای خروجی گرفتن موجود نیست.
          </div>
        ) : (
          <Form>
            <Form.Group className="mb-3">
              <Form.Label className="Trans ">بازه زمانی</Form.Label>
              <Form.Select
                value={selectedRange}
                onChange={(event) => setSelectedRange(event.target.value)}
              >
                {RANGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Form.Group className="d-flex gap-2 me-1 mt-0">
              <div className="col-6">
                <Form.Label className="Trans">عنوان فعالیت</Form.Label>
                <div className="d-flex">
                  <Form.Select
                    className={`form-select text-start w-50 IN1 ${
                      textFilters.eventTitle !== "" ? "selected" : ""
                    }`}
                    style={{ width: "36%" }}
                    value={textFilters.eventTitle}
                    onChange={(event) =>
                      handleChange("eventTitle", event.target.value)
                    }
                  >
                    <option value=""></option>
                    {EVENT_TITLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control
                    className="IN2"
                    style={{ width: "64%" }}
                    type="text"
                    value={textFilters.title}
                    onChange={(event) =>
                      handleChange("title", event.target.value)
                    }
                  />
                </div>
              </div>
              <div className="col-6">
                <Form.Label className="Trans">مکان برگزاری</Form.Label>
                <Form.Select
                  className="form-select text-start"
                  value={textFilters.location}
                  onChange={(event) =>
                    handleChange("location", event.target.value)
                  }
                >
                  <option value=""></option>
                  {LOCATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Form.Select>
              </div>
            </Form.Group>

            <Form.Group className="d-flex gap-2 me-1 mt-3">
              <div className="col-6">
                <Form.Label className="Trans">مدرس</Form.Label>
                <Form.Control
                  type="text"
                  value={textFilters.teacher}
                  onChange={(event) =>
                    handleChange("teacher", event.target.value)
                  }
                />
              </div>
              <div className="col-6">
                <Form.Label className="Trans">مخاطب</Form.Label>
                <Form.Select
                  className="form-select text-start"
                  value={textFilters.userRole}
                  onChange={(event) =>
                    handleChange("userRole", event.target.value)
                  }
                >
                  <option value=""></option>
                  {USER_ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Form.Select>
              </div>
            </Form.Group>

            <Form.Group className="mt-3">
              <Form.Label className="Trans">توضیحات تکمیلی</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={textFilters.description}
                onChange={(event) =>
                  handleChange("description", event.target.value)
                }
              />
            </Form.Group>

            <small className="text-muted d-block mt-3">
               رویدادها خروجی گرفته میشوند که با تمام فیلترهای پرشده مطابقت
              داشته باشند.
            </small>
          </Form>
        )}
      </Modal.Body>

      <Modal.Footer className="border-0">
        <Button variant="outline-secondary" onClick={onHide}>
          انصراف
        </Button>
        <Button
          variant="primary"
          onClick={handleExportClick}
          disabled={events.length === 0 || isExporting}
        >
          {isExporting ? "در حال آماده‌سازی..." : "خروجی"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default ExportModal;

