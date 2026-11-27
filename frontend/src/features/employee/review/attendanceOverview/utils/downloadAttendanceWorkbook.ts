import { loadXlsxStyle } from "@/shared/utils/loadXlsx";

import type { AttendanceDay } from "../types/regularization.types";

/** Builds a month-view attendance workbook and starts a browser download. */
export async function downloadAttendanceWorkbook(
  days: AttendanceDay[],
  fileName: string,
  employee: { id: string; name: string } | null = null,
  monthLabel = "",
  year: number | string = "",
  companyName = "",
): Promise<void> {
  const XLSX = await loadXlsxStyle();
  const monthYear = `${new Date(`${monthLabel} 1, ${year}`).toLocaleString("en-US", {
    month: "short",
  })}-${String(year).slice(-2)}`;
  const getWorkStatus = (day: AttendanceDay) => {
    const status = String(day.status ?? "").trim();
    const secondaryStatus = String(day.secondaryStatus ?? "").trim();
    if (!status || status === "-") return secondaryStatus || status;
    if (!secondaryStatus || secondaryStatus === "-" || status.split("+").includes(secondaryStatus)) {
      return status;
    }
    return `${status}+${secondaryStatus}`;
  };
  const metricRows: {
    label: string;
    value: (day: AttendanceDay) => string | undefined;
  }[] = [
    { label: "Shift", value: (day) => day.shift },
    { label: "Work Status", value: getWorkStatus },
    { label: "Check In", value: (day) => day.checkIn },
    { label: "Check Out", value: (day) => day.checkOut },
    { label: "Over Time", value: (day) => day.overtime ?? day.overTime },
    { label: "Processed OT", value: (day) => day.processedOvertime },
    { label: "Work Hours", value: (day) => day.workHours },
    { label: "Break Hours", value: (day) => day.breakHours },
    { label: "Gross Work Hours", value: (day) => day.grossWorkHours },
    { label: "Early In", value: (day) => day.earlyIn },
    { label: "Late In", value: (day) => day.lateIn },
    { label: "Early Out", value: (day) => day.earlyOut },
    { label: "Over Stay", value: (day) => day.overStay },
    { label: "Short Fall", value: (day) => day.shortFall },
  ];
  const rows: (string | number)[][] = [
    ["Company", companyName],
    ["Employee Id", employee?.id ?? "", "Name", employee?.name ?? ""],
    ["Month", monthYear],
    [],
    ["Date", ...days.map((day) => `${day.date}     ${day.day}`)],
    ...metricRows.map(({ label, value }) => [
      label,
      ...days.map((day) => value(day) ?? ""),
    ]),
  ];
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  worksheet["!cols"] = [
    { wch: 22 },
    ...days.map(() => ({ wch: 14 })),
  ];
  const headingStyle = {
    fill: { patternType: "solid", fgColor: { rgb: "4472C4" } },
    font: { color: { rgb: "FFFFFF" }, bold: true },
    alignment: { horizontal: "center" },
  };
  const gridBorder = {
    top: { style: "thin", color: { rgb: "B7C9D6" } },
    bottom: { style: "thin", color: { rgb: "B7C9D6" } },
    left: { style: "thin", color: { rgb: "B7C9D6" } },
    right: { style: "thin", color: { rgb: "B7C9D6" } },
  };
  for (let row = 4; row < 5 + metricRows.length; row += 1) {
    for (let column = 0; column <= days.length; column += 1) {
      const cellAddress = XLSX.utils.encode_cell({ r: row, c: column });
      const cell = worksheet[cellAddress] ?? (worksheet[cellAddress] = { t: "s", v: "" });
      cell.s = { ...cell.s, border: gridBorder };
    }
  }
  // Style the complete date heading row, including the "Date" label.
  for (let column = 0; column <= days.length; column += 1) {
    const cell = worksheet[XLSX.utils.encode_cell({ r: 4, c: column })];
    if (cell) cell.s = { ...cell.s, ...headingStyle };
  }
  // Keep metric names visually distinct as column headings in the export.
  for (let row = 5; row < 5 + metricRows.length; row += 1) {
    const cell = worksheet[XLSX.utils.encode_cell({ r: row, c: 0 })];
    if (cell) {
      cell.s = {
        ...cell.s,
        fill: { patternType: "solid", fgColor: { rgb: "DCEAF7" } },
        font: { bold: true, color: { rgb: "1F4E78" } },
      };
    }
  }
  worksheet["!merges"] = [
    { s: { r: 0, c: 1 }, e: { r: 0, c: days.length } },
    { s: { r: 1, c: 3 }, e: { r: 1, c: days.length } },
    { s: { r: 2, c: 1 }, e: { r: 2, c: days.length } },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance Overview");
  XLSX.writeFile(workbook, fileName);
}
