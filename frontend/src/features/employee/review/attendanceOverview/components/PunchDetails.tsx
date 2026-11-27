import { Calendar, FileSpreadsheet } from "lucide-react";
import noPunchesImage from "../../../../../assets/images/no punch image.png";
import { loadXlsxStyle } from "@/shared/utils/loadXlsx";
import type { PunchDetailsProps } from "../types/attendanceOverview.types";

export default function PunchDetails({
  employee,
  selectedDate,
  selectedMonthNumber,
  selectedYear,
  activeDay,
  punchTab,
  punches,
  onPunchTabChange,
}: PunchDetailsProps) {
  const downloadPunchDetails = async () => {
    const XLSX = await loadXlsxStyle();
    const dateLabel = `${String(selectedDate).padStart(2, "0")}/${String(selectedMonthNumber).padStart(2, "0")}/${selectedYear}`;
    const rows: (string | number)[][] = punchTab === "raw"
      ? [
          ["Punch Details"],
          ["Employee ID", employee?.id ?? "", "Employee Name", employee?.name ?? ""],
          ["Date", dateLabel],
          ["Punch Type", "Time", "Source"],
          ...(punches.length
            ? punches.map((punch) => [punch.type, punch.time, punch.source])
            : [["No punches recorded", "", ""]]),
        ]
      : [
          ["Processed Punch Details"],
          ["Employee ID", employee?.id ?? "", "Employee Name", employee?.name ?? ""],
          ["Date", dateLabel],
          ["Field", "Value"],
          ["Shift", activeDay?.shift ?? ""],
          ["Work Status", activeDay?.status ?? ""],
          ["Check In", activeDay?.checkIn ?? ""],
          ["Check Out", activeDay?.checkOut ?? ""],
          ["Work Hours", activeDay?.workHours ?? ""],
          ["Break Hours", activeDay?.breakHours ?? ""],
          ["Overtime", activeDay?.overtime ?? activeDay?.overTime ?? ""],
        ];
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet["!cols"] = [{ wch: 22 }, { wch: 24 }, { wch: 32 }, { wch: 24 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Punch Details");

    const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const file = new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Punch_Details_${selectedYear}-${String(selectedMonthNumber).padStart(2, "0")}-${String(selectedDate).padStart(2, "0")}.xlsx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="rounded-xl border border-black bg-white p-5 shadow-sm font-[Urbanist]">
      <div className="mb-3 flex items-center justify-between font-[Urbanist]">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 font-[Urbanist]">
          Punch Details
          <button
            type="button"
            onClick={() => void downloadPunchDetails()}
            aria-label="Download Punch Details Excel"
            title="Download Punch Details Excel"
            className="rounded p-1 text-emerald-700 transition-colors hover:bg-emerald-50"
          >
            <FileSpreadsheet className="h-4 w-4 font-[Urbanist]" />
          </button>
        </h3>

        <span className="flex items-center gap-1 text-xs font-medium text-sky-700 font-[Urbanist]">
          <Calendar className="h-3.5 w-3.5 font-[Urbanist]" />
          {String(selectedDate).padStart(2, "0")}/
          {String(selectedMonthNumber).padStart(2, "0")}/{selectedYear}
        </span>
      </div>

      <div className="mb-4 flex gap-2 font-[Urbanist]">
        <button
          type="button"
          onClick={() => onPunchTabChange("processed")}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            punchTab === "processed"
              ? "bg-sky-200 font-semibold text-sky-800"
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          Processed Punches
        </button>

        <button
          type="button"
          onClick={() => onPunchTabChange("raw")}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            punchTab === "raw"
              ? "bg-sky-200 font-semibold text-sky-800"
              : "text-slate-400 hover:text-slate-600"
          }`}
        >
          Raw Punches
        </button>
      </div>

      {punchTab === "raw" && activeDay?.checkIn ? (
        <ul className="divide-y divide-slate-100 font-[Urbanist]">
          {punches.map((punch, index) => (
            <li
              key={`${punch.time}-${index}`}
              className="flex items-center justify-between py-2 text-sm font-[Urbanist]"
            >
              <span className="flex items-center gap-2 font-[Urbanist]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    punch.type === "In" ? "bg-emerald-500" : "bg-red-500"
                  }`}
                />

                {punch.time}

                <span className="text-xs text-slate-400 font-[Urbanist]">({punch.type})</span>
              </span>

              <span className="text-xs text-slate-400 font-[Urbanist]">{punch.source}</span>
            </li>
          ))}
        </ul>
      ) : (
       <div className="flex flex-col items-center justify-center py-6 text-center font-[Urbanist]">
  <img
    src={noPunchesImage}
    alt="No Punches"
    className="h-32 w-32 object-contain font-[Urbanist]"
  />

  <div className="mt-4 w-full rounded-lg bg-slate-100 py-2.5 text-sm font-semibold text-slate-500 font-[Urbanist]">
    No Punches
  </div>
</div>
      )}
    </div>
  );
}
