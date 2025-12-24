// 


import React, { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Modal, Form, Button, Table, CloseButton } from "react-bootstrap";
import EventDetailsModal from "./EventDetailsModal";
import "../css/classes.css";
import { GrSearch } from "react-icons/gr";
import DateObject from "react-date-object";
import persian from "react-date-object/calendars/persian";
import persian_fa from "react-date-object/locales/persian_fa";

const SEARCHABLE_FIELDS = [
  "eventTitle",
  "title",
  "description",
  "location",
  "timeRange",
  "teacher",
  "userRole",
  "dateKey",
];

const escapeRegExp = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const stringify = (value) => (value === null || value === undefined ? "" : String(value));

const normalizeText = (value = "") =>
  stringify(value)
    .toLowerCase()
    .replace(/\u200c/g, "") // remove zero-width non-joiners (ZWNJ)
    .replace(/[\u064a\u06cc]/g, "ی")
    .replace(/[\u0643\u06a9]/g, "ک")
    .replace(/\s+/g, " ")
    .trim();

const removeSpaces = (value = "") => value.replace(/\s+/g, "");

const buildRegexpFromString = (text = "") =>
  new RegExp(escapeRegExp(text), "gi");

const WEEKDAY_KEYWORDS = [
  { index: 0, aliases: ["saturday", "شنبه"] },
  { index: 1, aliases: ["sunday", "یکشنبه", "یک‌شنبه", "یک شنبه"] },
  { index: 2, aliases: ["monday", "دوشنبه", "دو شنبه", "دو‌شنبه"] },
  { index: 3, aliases: ["tuesday", "سه‌شنبه", "سه شنبه", "سهشنبه"] },
  { index: 4, aliases: ["wednesday", "چهارشنبه"] },
  { index: 5, aliases: ["thursday", "پنجشنبه", "پنج‌شنبه", "پنج شنبه"] },
  { index: 6, aliases: ["friday", "جمعه"] },
];

/**
 * analyzeQuery (اصلاح‌شده)
 *
 * نکات مهم:
 * - ابتدا تمام aliasها را flatten کرده و به‌صورت descending بر اساس طول مرتب می‌کنیم
 *   تا aliasهای طولانی‌تر (مثلاً "یکشنبه") قبل از کوتاه‌ترها ("شنبه") بررسی شوند.
 * - برای انعطاف در برابر فاصله‌ها و نیم‌فاصله‌ها، فضای داخل aliasها را به "\\s*" تبدیل می‌کنیم.
 * - پس از شناسایی یک alias، آن را از متن حذف می‌کنیم (replace) تا از matchهای تکراری جلوگیری شود.
 */
const analyzeQuery = (rawQuery = "") => {
  const normalized = normalizeText(rawQuery);
  if (!normalized) {
    return { textNeedle: "", weekdayIndexes: new Set() };
  }

  // flatten aliases into list of { index, aliasNormalized, length }
  const flat = [];
  WEEKDAY_KEYWORDS.forEach(({ index, aliases }) => {
    aliases.forEach((alias) => {
      const aliasNormalized = normalizeText(alias);
      if (aliasNormalized) {
        flat.push({ index, aliasNormalized, length: aliasNormalized.length });
      }
    });
  });

  // sort by length desc so longer phrases (مثل "یکشنبه") match before shorter ("شنبه")
  flat.sort((a, b) => b.length - a.length);

  // use textPortion (mutable) for both test and replace
  let textPortion = normalized;
  const weekdayIndexes = new Set();

  flat.forEach(({ index, aliasNormalized }) => {
    if (!aliasNormalized) return;

    // allow flexible spaces: "یک شنبه", "یک‌شنبه", "یکشنبه"
    const pattern = aliasNormalized.replace(/\s+/g, "\\s*");
    // global + case-insensitive
    const regex = new RegExp(pattern, "gi");

    // IMPORTANT: test against textPortion (not original normalized)
    if (regex.test(textPortion)) {
      weekdayIndexes.add(index);
      // remove all occurrences from textPortion
      textPortion = textPortion.replace(regex, " ");
    }
  });

  const textNeedle = normalizeText(textPortion);
  return { textNeedle, weekdayIndexes };
};


const buildDateObjectFromEvent = (event = {}) => {
  try {
    if (event?.date) {
      const year = Number(event.date.year);
      const month =
        event.date.month?.number ?? Number(event.date.month) ?? undefined;
      const day = Number(event.date.day);
      if (year && month && day) {
        return new DateObject({
          calendar: persian,
          locale: persian_fa,
          year,
          month,
          day,
        });
      }
    }

    if (event?.dateKey) {
      const [yearStr, monthStr, dayStr] = event.dateKey.split("-");
      const year = Number(yearStr);
      const month = Number(monthStr);
      const day = Number(dayStr);
      if (year && month && day) {
        return new DateObject({
          calendar: persian,
          locale: persian_fa,
          year,
          month,
          day,
        });
      }
    }
  } catch (err) {
    console.warn("Unable to construct DateObject for event", event, err);
  }

  return null;
};

// Fix: Always use Persian calendar to get weekday index, never Gregorian
const getEventWeekdayIndex = (event = {}) => {
  if (event?.date?.weekDay?.index !== undefined) {
    return Number(event.date.weekDay.index);
  }

  if (event?.weekDayIndex !== undefined) {
    return Number(event.weekDayIndex);
  }

  const dateObject = buildDateObjectFromEvent(event);
  if (dateObject) {
    // dateObject is already in Persian calendar, so weekDay.index is correct
    return Number(dateObject.weekDay?.index ?? null);
  }

  // Fallback: parse dateKey as Jalali date and create DateObject
  if (event?.dateKey) {
    const [yearStr, monthStr, dayStr] = event.dateKey.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    if (year && month && day) {
      try {
        const jalaliDate = new DateObject({
          calendar: persian,
          locale: persian_fa,
          year,
          month,
          day,
        });
        return Number(jalaliDate.weekDay?.index ?? null);
      } catch (err) {
        console.warn("Failed to parse dateKey as Jalali date", event.dateKey, err);
      }
    }
  }

  return null;
};

function Searchbox({
  show = false,
  onHide = () => {},
  events = [],
  onDelete,
  onEdit,
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const dialog = document.querySelector(".custom-dialog");
    if (dialog) {
      dialog.style.maxWidth = "670px";
      dialog.style.margin = "auto";
    }
  }, [show])

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);

    return () => clearTimeout(handle);
  }, [query]);

  useEffect(() => {
    if (!show) {
      setQuery("");
      setDebouncedQuery("");
    }
  }, [show]);

  const { textNeedle, weekdayIndexes } = useMemo(
    () => analyzeQuery(debouncedQuery),
    [debouncedQuery]
  );

  const results = useMemo(() => {
    if (!debouncedQuery) {
      return [];
    }

    return events.filter((event) => {
      if (!event) {
        return false;
      }

      if (weekdayIndexes.size > 0) {
        const eventWeekday = getEventWeekdayIndex(event);
        if (eventWeekday === null || !weekdayIndexes.has(eventWeekday)) {
          return false;
        }
      }

      if (!textNeedle) {
        return true;
      }

      return SEARCHABLE_FIELDS.some((field) => {
        const fieldValue = event[field];
        if (fieldValue === undefined || fieldValue === null) {
          return false;
        }
        return normalizeText(fieldValue).includes(textNeedle);
      });
    });
  }, [events, debouncedQuery, textNeedle, weekdayIndexes]);

  const highlightMatch = (value) => {
    const text = stringify(value);

    if (!debouncedQuery) {
      return text;
    }

    const regex = new RegExp(`(${escapeRegExp(debouncedQuery)})`, "gi");

    return text.split(regex).map((part, index) =>
      index % 2 === 1 ? (
        <mark key={`highlight-${index}`} className="px-0">
          {part}
        </mark>
      ) : (
        <Fragment key={`text-${index}`}>{part}</Fragment>
      )
    );
  };

  const formatDateDisplay = (dateObj, dateKey) => {
    if (dateKey) return dateKey;
    try {
      if (dateObj && typeof dateObj === "object") {
        const y = dateObj.year;
        const m =
          (dateObj.month && (dateObj.month.number || dateObj.month)) || "";
        const d = dateObj.day;
        return [y, m, d].filter(Boolean).join("-");
      }
    } catch {
      // ignore
    }
    return "";
  };

  return (
    <Modal show={show} centered onHide={onHide} size="lg" dialogClassName="custom-dialog">
      <Modal.Header closeButton className="border-0">

      </Modal.Header>
      <Modal.Body className="border-0 pt-0">
        <Form
          className="mb-3"
          onSubmit={(e) => {
            e.preventDefault();
          }}
        >
          <Form.Group controlId="searchInput">
            <div className="position-relative">
              <GrSearch
                size={18}
                className="position-absolute top-50 translate-middle-y start-0 ms-3 text-muted"
                style={{ fontWeight: "bold" }}
              />
              <Form.Control
                ref={inputRef}
                type="text"
                placeholder="عبارتی را برای جست‌وجوی رویدادها تایپ کنید..."
                value={query}
                autoFocus
                className="ps-5 pe-5"
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <CloseButton
                  className="position-absolute top-50 translate-middle-y end-0 me-3"
                  onClick={() => {
                    setQuery("");
                    setTimeout(() => inputRef.current?.focus(), 0);
                  }}
                  aria-label="پاک کردن جست‌وجو"
                />
              )}
            </div>
          </Form.Group>
        </Form>

        {!debouncedQuery && (
          <div className="py-4 text-center text-muted">
            برای جست‌وجو در رویدادها شروع به تایپ کنید...
          </div>
        )}

        {debouncedQuery && (
          <div className="table-responsive" style={{ maxHeight: "50vh" }}>
            {results.length > 0 ? (
              <Table className="table table-sm text-center mb-0">
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">عنوان فعالیت</th>
                    <th scope="col">مکان برگزاری</th>
                    <th scope="col">بازه زمانی</th>
                    <th scope="col">جزئیات</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((event, index) => (
                    <tr key={event?.id ?? `${event?.title}-${index}`}>
                      <th scope="row">{index + 1}</th>
                      <td>
                        {highlightMatch(
                          `${stringify(event?.eventTitle)} ${stringify(
                            event?.title
                          )}`.trim()
                        )}
                      </td>
                      <td>{highlightMatch(event?.location)}</td>
                      <td>{highlightMatch(event?.timeRange)}</td>
                      <td>
                        <a
                          className="text A text-decoration-none"
                          onClick={() => {
                            setSelectedEvent(event);
                            setShowDetails(true);
                          }}
                        >
                          جزئیات بیشتر
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            ) : (
              <div className="py-4 text-center text-muted">
                نتیجه‌ای برای «{debouncedQuery}» یافت نشد.
              </div>
            )}
          </div>
        )}
      </Modal.Body>

      <Modal.Footer className="border-0">
        <Button variant="outline-secondary" onClick={onHide}>
          انصراف
        </Button>
      </Modal.Footer>

      <EventDetailsModal
        show={showDetails}
        handleClose={() => setShowDetails(false)}
        event={selectedEvent}
        onDelete={onDelete}
        onEdit={(ev) => {
          setShowDetails(false);
          if (onEdit) onEdit(ev);
        }}
      />
    </Modal>
  );
}

export default Searchbox;
