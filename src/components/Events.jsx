import React, { useState } from "react";
import "../css/classes.css";

const Events = ({ selectedDate, eventsByDate, onShowDetails }) => {
  if (
    !selectedDate ||
    !selectedDate.year ||
    !selectedDate.month ||
    !selectedDate.day ||
    !eventsByDate
  ) {
    return <p>اطلاعات کافی برای نمایش رویدادها وجود ندارد</p>;
  }

  const key = `${selectedDate.year}-${selectedDate.month.number}-${selectedDate.day}`;
  const events = Array.isArray(eventsByDate[key]) ? eventsByDate[key] : [];

  const groupedEvents = events.reduce((acc, event) => {
    const timeKey = event.timeRange;
    if (!acc[timeKey]) acc[timeKey] = [];
    acc[timeKey].push(event);
    return acc;
  }, {});

  const [openIndexes, setOpenIndexes] = useState({});

  const toggleAccordion = (index) => {
    setOpenIndexes((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <>
      <div className="card mb-3" style={{ height: "47vh" }}>
        <div className="card-header F">رویدادها</div>
        <div className="card-body scroll-container">
          <table className="table table-sm text-center">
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
              {events.length === 0 ? (
                <tr>
                  <td colSpan="5">هیچ رویدادی ثبت نشده است</td>
                </tr>
              ) : (
                events.map((event, index) => (
                  <tr key={index}>
                    <th scope="row">{index + 1}</th>
                    <td>{`${event.eventTitle} ${event.title}`}</td>
                    <td>{event.location}</td>
                    <td>{event.timeRange}</td>
                    <td>
                      <a className="text A text-decoration-none" onClick={() => onShowDetails(event)}>
                        جزئیات بیشتر
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ height: "44vh" }}>
        <div className="card-header F">کلاس‌ها</div>
        <div className="card-body scroll-container">
          <div className="accordion">
            {events.length === 0 ? (
              <p>هیچ رویدادی ثبت نشده است</p>
            ) : (
              Object.entries(groupedEvents).map(([timeRange, group], index) => {
                const isOpen = openIndexes[index];

                return (
                  <div className="accordion-item" key={index}>
                    <h2 className="accordion-header">
                      <button
                        className={`accordion-button ${isOpen ? "" : "collapsed"}`}
                        type="button"
                        onClick={() => toggleAccordion(index)}
                      >
                        کلاس‌ها {timeRange}
                      </button>
                    </h2>

                    {isOpen && (
                      <div className="accordion-collapse show">
                        <div className="accordion-body d-flex">
                          <div className="class-tags">
                            {group.map((event, i) => (
                              <span key={i} className="class-tag">
                                {event.location}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Events;
