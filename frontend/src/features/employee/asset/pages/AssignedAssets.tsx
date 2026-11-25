import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { History, Package } from "lucide-react";
import AssetNavbar from "../components/AssetNavbar";
import { useAssetManagement } from "../hooks/useAssetManagement";

function formatColumnLabel(label: string) {
  return label
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase())
    .replace(/\bId\b/g, "ID");
}

function getStatusClasses(status: string) {
  const normalized = status.toLowerCase();

  if (normalized.includes("reject") || normalized.includes("declin")) {
    return "bg-rose-50 text-rose-700 ring-rose-200";
  }
  if (normalized.includes("pending") || normalized.includes("review")) {
    return "bg-amber-50 text-amber-700 ring-amber-200";
  }
  if (
    normalized.includes("allocat") ||
    normalized.includes("assign") ||
    normalized.includes("approv") ||
    normalized.includes("complete")
  ) {
    return "bg-emerald-50 text-emerald-700 ring-emerald-200";
  }

  return "bg-slate-100 text-slate-700 ring-slate-200";
}

export default function AssignedAssets() {
  const { historySection } = useAssetManagement();

  const records = historySection?.records ?? [];
  const headers = records[0]?.fields ?? [];

  return (
    <div className="space-y-5">
      <AssetNavbar />

      <Card className="rounded-2xl border border-slate-200 bg-white py-0 shadow-sm ring-0">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <History size={20} strokeWidth={1.8} />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                Asset history
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Review your assigned assets and past requests.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-100">
            <Package size={14} />
            {records.length} {records.length === 1 ? "record" : "records"}
          </span>
        </div>

        <CardContent className="p-0">
          {records.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="mb-3 flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <Package size={22} />
              </span>
              <h3 className="font-semibold text-slate-800">
                No assigned assets found
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Approved and allocated assets will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    {headers.map((field) => (
                      <th
                        key={field.label}
                        scope="col"
                        className="whitespace-nowrap px-5 py-3.5"
                      >
                        {formatColumnLabel(field.label)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((record, rowIndex) => (
                    <tr
                      key={rowIndex}
                      className="transition-colors hover:bg-sky-50/50"
                    >
                      {record.fields.map((field) => {
                        const value =
                          field.value != null && field.value !== ""
                            ? String(field.value)
                            : "—";
                        const isStatus = field.label
                          .toLowerCase()
                          .includes("status");

                        return (
                          <td
                            key={field.label}
                            className={`px-5 py-4 text-slate-600 ${
                              field.label.toLowerCase().includes("configuration")
                                ? "max-w-72 whitespace-normal"
                                : "whitespace-nowrap"
                            }`}
                          >
                            {isStatus ? (
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${getStatusClasses(value)}`}
                              >
                                {value}
                              </span>
                            ) : field.label.toLowerCase().includes("assetname") ? (
                              <span className="font-semibold text-slate-800">
                                {value}
                              </span>
                            ) : (
                              value
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}