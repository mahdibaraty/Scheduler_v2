// exportExcel.js
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

const normalizeDateKey = (event) => {
  if (event?.dateKey) {
    return event.dateKey;
  }

  const year = event?.date?.year;
  const month =
    event?.date?.month?.number ??
    (typeof event?.date?.month === "number" ? event.date.month : undefined);
  const day = event?.date?.day;

  if (!year || !month || !day) {
    return "";
  }

  return `${year}-${month}-${day}`;
};

const prepareEventsForExport = (events = []) =>
  events.map((ev) => ({
    title: ev.title,
    teacher: ev.teacher || "",
    audience: ev.userRole || "",
    location: ev.location || "",
    fee: ev.tuition || 0,
    date: normalizeDateKey(ev),
    startTime: ev.startTime,
    endTime: ev.endTime,
    description: ev.description || "",
  }));

export const exportEventsToExcel = (
  eventsSource,
  setToastContent,
  setShowToast,
  options = {}
) => {
  const { filename = "لیست رویدادها.xlsx" } = options;

  let rawEvents = [];

  if (Array.isArray(eventsSource)) {
    rawEvents = eventsSource;
  } else if (eventsSource && typeof eventsSource === "object") {
    Object.keys(eventsSource).forEach((dateKey) => {
      const eventsForDate = eventsSource[dateKey];
      if (Array.isArray(eventsForDate)) {
        rawEvents.push(...eventsForDate);
      }
    });
  }

  const allEvents = prepareEventsForExport(rawEvents);

  if (allEvents.length === 0) {
    setToastContent({
      title: "خطا",
      message: "هیچ رویدادی برای خروجی وجود ندارد",
      variant: "danger",
    });
    setShowToast(true);
    return false;
  }

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("رویدادها");

  worksheet.columns = [
    { header: "ردیف", key: "id", width: 8 },
    { header: "عنوان", key: "title", width: 20 },
    { header: "مدرس", key: "teacher", width: 18 },
    { header: "مخاطب", key: "audience", width: 18 },
    { header: "مکان برگزاری", key: "location", width: 30 },
    { header: "شهریه", key: "fee", width: 20 },
    { header: "تاریخ", key: "date", width: 15 },
    { header: "ساعت شروع", key: "startTime", width: 15 },
    { header: "ساعت پایان", key: "endTime", width: 15 },
    { header: "توضیحات", key: "description", width: 30 },
  ];

  worksheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, size: 12 };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFD9E1F2" },
    };
    cell.border = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
  });

  allEvents.forEach((event, index) => {
    const row = worksheet.addRow({
      id: index + 1,
      ...event,
    });

    row.eachCell((cell, colNumber) => {
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };

      if (colNumber === 6) {
        const numericValue = parseInt(cell.value, 10) || 0;
        cell.value = numericValue.toLocaleString("fa-IR") + " تومان";
      }
    });
  });

  worksheet.pageSetup = {
    paperSize: 9,
    orientation: "landscape",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    horizontalCentered: true,
    margins: {
      left: 0.5,
      right: 0.5,
      top: 0.5,
      bottom: 0.5,
      header: 0.3,
      footer: 0.3,
    },
  };

  worksheet.views = [{ rightToLeft: true }];

  return workbook.xlsx.writeBuffer().then((buffer) => {
    saveAs(new Blob([buffer]), filename);
    return true;
  });
};
