import { useState } from "react";
import { apiUrl, fetchWithSession } from "@/app/apiFetch";
import { fetchFileObjectUrl } from "@/app/fileAccess";
 
import { Card, CardContent } from "@/components/ui/card";
 
import {
 Eye,
 Download,
 X,
 Maximize2,
 Minimize2,
} from "lucide-react";
import { toast } from "react-toastify";
 
import {
 PROFILE_ICONS,
 HIDDEN_FIELDS,
} from "../constants/profile.constants";
 
import type { ProfileSectionProps } from "../types/profile.types";
 
interface DocumentAction {
 view?: boolean;
 download?: boolean;
 url?: string;
 filePath?: string;
}
 
export default function ProfileTable({
 section,
}: ProfileSectionProps) {
 const Icon = PROFILE_ICONS[section.icon];
 
 // =====================================================
 // PREVIEW STATE
 // =====================================================
 
 const [previewUrl, setPreviewUrl] =
 useState<string | null>(null);
 
 const [previewFileName, setPreviewFileName] =
 useState<string>("");
 
 const [previewError, setPreviewError] =
 useState<boolean>(false);
 
 const [isMaximized, setIsMaximized] = useState(false);
 
 // =====================================================
 // GET DOCUMENT URL
 // =====================================================
 
 const getDocumentUrl = (
action: DocumentAction,
 ): string | null => {
 const filePath =
action.url || action.filePath;
 
 if (!filePath) {
 return null;
 }
 
 // If backend already returns complete URL
 if (
 filePath.startsWith("http://") ||
 filePath.startsWith("https://")
 ) {
 return filePath;
 }
 
 // Links from this API (/api/...) get the API address in front
 if (filePath.startsWith("/api/")) {
 return apiUrl(filePath);
 }
 
 // Keep /documents/... unchanged
 // Vite proxy will forward it to backend
 return filePath.startsWith("/")
 ? filePath
 : `/${filePath}`;
 };
 
 // =====================================================
 // VIEW
 // =====================================================
 
 // The file is fetched with the login session (refreshing it if needed) and
 // shown from a blob address, so an expired access token cannot break it.
 const handleView = async (
action: DocumentAction,
 ) => {
 const url = getDocumentUrl(action);
 
 if (!url) {
 toast.error("No file available to preview.");
 return;
 }
 
 const fileName = decodeURIComponent(
 url.split("/").pop() ||
 "document.pdf",
 );
 
 setPreviewFileName(fileName);
 setPreviewError(false);
 
 try {
 setPreviewUrl(await fetchFileObjectUrl(url));
 } catch (error) {
 console.error("Document preview error:", error);
 setPreviewUrl(null);
 setPreviewError(true);
 }
 };
 
 // =====================================================
 // DOWNLOAD
 //
 // DOWNLOAD FILE
 // AND OPEN SAME PREVIEW MODEL
 // =====================================================
const handleDownload = async (
action: DocumentAction,
) => {
 const url = getDocumentUrl(action);
 
 if (!url) {
  toast.error("No file available to download.");
 return;
 }
 
 try {
 const response = await fetchWithSession(url);
 
 if (!response.ok) {
 throw new Error(`HTTP ${response.status}`);
 }
 
 const blob = await response.blob();
 
 const blobUrl = window.URL.createObjectURL(blob);
 
 const fileName = decodeURIComponent(
 url.split("/").pop() || "document.pdf",
 );
 
 const link = document.createElement("a");
 
 link.href = blobUrl;
 link.download = fileName;
 
 // IMPORTANT:
 // Do NOT set target="_blank"
 // Do NOT call handleView()
 // Do NOT call setPreviewUrl()
 
 document.body.appendChild(link);
 link.click();
 document.body.removeChild(link);
 
 // Give Chrome enough time to start the download
 setTimeout(() => {
 window.URL.revokeObjectURL(blobUrl);
 }, 1000);
 
 } catch (error) {
 console.error("Document download error:", error);
 alert("Failed to download document.");
 }
};
 // =====================================================
 // CLOSE PREVIEW
 // =====================================================
 
const handleClosePreview = () => {
 // Release the preview blob URL
 if (
 previewUrl &&
 previewUrl.startsWith("blob:")
 ) {
 window.URL.revokeObjectURL(previewUrl);
 }
 
 setPreviewUrl(null);
 setPreviewFileName("");
 setPreviewError(false);
 setIsMaximized(false); // Add this line
};
 
 // =====================================================
 // NO RECORDS
 // =====================================================
 
 if (!section.records?.length) {
 return (
 <div className="w-full rounded-xl border border-[#1F2937] bg-white px-4 py-10 text-center text-slate-500">
 No records found.
 </div>
 );
 }
 
 // =====================================================
 // TABLE HEADERS
 // =====================================================
 
 const headers =
section.records[0].fields.filter(
 (field) =>
 !HIDDEN_FIELDS.includes(
field.label,
 ),
 );
 
 if (section.title === "Family Details") {
 return (
 <section className="mx-[-0.75rem] w-[calc(100%+1.5rem)] overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm sm:mx-[-1rem] sm:w-[calc(100%+2rem)]">
 <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-7">
 <div className="flex min-w-0 items-center gap-3">
 <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-100">
 {Icon && <Icon className="h-5 w-5 text-blue-600" />}
 </div>
 <h2 className="truncate text-xl font-bold text-slate-900">
 {section.title}
 </h2>
 </div>
 <p className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-[13px] font-semibold text-blue-800">
 {section.records.length} {section.records.length === 1 ? "Record" : "Records"}
 </p>
 </div>
 
 <div className="w-full overflow-x-auto">
 <table className="w-full min-w-[900px] border-collapse">
 <thead>
 <tr className="bg-slate-50">
 {headers.map((field) => (
 <th
 key={field.label}
 scope="col"
 className="whitespace-nowrap border border-slate-300 px-5 py-4 text-left text-[13px] font-bold uppercase tracking-wide text-slate-900"
 >
 {field.label}
 </th>
 ))}
 </tr>
 </thead>
 <tbody>
 {section.records.map((record, recordIndex) => (
 <tr
 key={recordIndex}
 className="transition-colors even:bg-slate-50/60 hover:bg-blue-50/70"
 >
 {headers.map((field) => {
 const value = record.fields.find(
 (item) => item.label === field.label,
 )?.value;
 
 return (
 <td
 key={field.label}
 className="whitespace-nowrap border border-slate-300 px-5 py-6 text-[15px] font-medium text-slate-900"
 >
 {value == null ? "-" : String(value)}
 </td>
 );
 })}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </section>
 );
 }
 
 if (section.title === "Education") {
 return (
 <section className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
 <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
 <div className="flex min-w-0 items-center gap-3">
 <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-100">
 {Icon && <Icon className="h-5 w-5 text-blue-600" />}
 </div>
 <div className="min-w-0">
 <h2 className="truncate text-xl font-bold text-slate-900">
 {section.title}
 </h2>
 <p className="mt-0.5 text-sm text-slate-500">
 Academic qualifications
 </p>
 </div>
 </div>
 <p className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-[13px] font-semibold text-blue-800">
 {section.records.length} {section.records.length === 1 ? "Record" : "Records"}
 </p>
 </div>
 
 <div className="w-full overflow-x-auto">
 <table className="w-full min-w-[1100px] border-collapse">
 <thead>
 <tr className="bg-slate-50">
 {headers.map((field) => (
 <th
 key={field.label}
 scope="col"
 className="whitespace-nowrap border border-slate-200 px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-800"
 >
 {field.label}
 </th>
 ))}
 </tr>
 </thead>
 <tbody>
 {section.records.map((record, recordIndex) => (
 <tr
 key={recordIndex}
 className="transition-colors even:bg-slate-50/60 hover:bg-blue-50/70"
 >
 {headers.map((field) => {
 const value = record.fields.find(
 (item) => item.label === field.label,
 )?.value;
 
 return (
 <td
 key={field.label}
 className="whitespace-nowrap border border-slate-200 px-5 py-5 text-sm font-medium text-slate-900"
 >
 {value == null ? "-" : String(value)}
 </td>
 );
 })}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </section>
 );
 }
 
 if (section.title === "Experience") {
 return (
 <section className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
 <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
 <div className="flex min-w-0 items-center gap-3">
 <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-100">
 {Icon && <Icon className="h-5 w-5 text-blue-600" />}
 </div>
 <div className="min-w-0">
 <h2 className="truncate text-xl font-bold text-slate-900">
 {section.title}
 </h2>
 <p className="mt-0.5 text-sm text-slate-500">
 Your professional experience
 </p>
 </div>
 </div>
 <p className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-[13px] font-semibold text-blue-800">
 {section.records.length} {section.records.length === 1 ? "Record" : "Records"}
 </p>
 </div>
 
 <div className="w-full overflow-x-auto">
 <table className="w-full min-w-[1200px] border-collapse">
 <thead>
 <tr className="bg-slate-50">
 {headers.map((field) => (
 <th
 key={field.label}
 scope="col"
 className="whitespace-nowrap border border-slate-200 px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-800"
 >
 {field.label}
 </th>
 ))}
 </tr>
 </thead>
 <tbody>
 {section.records.map((record, recordIndex) => (
 <tr
 key={recordIndex}
 className="transition-colors even:bg-slate-50/60 hover:bg-blue-50/70"
 >
 {headers.map((field) => {
 const value = record.fields.find(
 (item) => item.label === field.label,
 )?.value;
 
 return (
 <td
 key={field.label}
 className="whitespace-nowrap border border-slate-200 px-5 py-5 text-sm font-medium text-slate-900"
 >
 {typeof value === "boolean"
 ? value
 ? "Yes"
 : "No"
 : value == null
 ? "-"
 : String(value)}
 </td>
 );
 })}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </section>
 );
 }
 
 if (section.title === "Bank Details") {
 return (
 <section className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
 <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
 <div className="flex min-w-0 items-center gap-3">
 <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-100">
 {Icon && <Icon className="h-5 w-5 text-blue-600" />}
 </div>
 <div className="min-w-0">
 <h2 className="truncate text-xl font-bold text-slate-900">
 {section.title}
 </h2>
 <p className="mt-0.5 text-sm text-slate-500">
 Your registered bank account
 </p>
 </div>
 </div>
 <p className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-[13px] font-semibold text-blue-800">
 {section.records.length} {section.records.length === 1 ? "Account" : "Accounts"}
 </p>
 </div>
 
 <div className="w-full overflow-x-auto">
 <table className="w-full min-w-[1100px] border-collapse">
 <thead>
 <tr className="bg-slate-50">
 {headers.map((field) => (
 <th
 key={field.label}
 scope="col"
 className="whitespace-nowrap border border-slate-200 px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-800"
 >
 {field.label}
 </th>
 ))}
 </tr>
 </thead>
 <tbody>
 {section.records.map((record, recordIndex) => (
 <tr
 key={recordIndex}
 className="transition-colors even:bg-slate-50/60 hover:bg-blue-50/70"
 >
 {headers.map((field) => {
 const value = record.fields.find(
 (item) => item.label === field.label,
 )?.value;
 
 return (
 <td
 key={field.label}
 className="whitespace-nowrap border border-slate-200 px-5 py-5 text-sm font-medium text-slate-900"
 >
 {typeof value === "boolean"
 ? value
 ? "Yes"
 : "No"
 : value == null
 ? "-"
 : String(value)}
 </td>
 );
 })}
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </section>
 );
 }
 
 return (
 <>
 <Card className="w-full max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
 <CardContent className="p-0">
 
 {/* =================================================
 SECTION HEADER
 ================================================= */}
 
 <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-7">
 <div className="flex min-w-0 items-center gap-3">
 <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 ring-1 ring-blue-100">
 {Icon && (
 <Icon className="h-5 w-5 text-blue-600" />
 )}
 </div>
 
 <div className="min-w-0">
 <h2 className="truncate text-xl font-bold text-slate-900">
 {section.title}
 </h2>
 </div>
 </div>
 <p className="shrink-0 rounded-full bg-blue-50 px-3 py-1.5 text-[13px] font-semibold text-blue-800">
 {section.records.length} Records
 </p>
 </div>
 
 {/* =================================================
 TABLE
 ================================================= */}
 
 <div className="w-full overflow-x-auto">
 <table className="w-full min-w-[900px] border-collapse">
 
 <thead>
 <tr className="border-y border-slate-200 bg-slate-50">
 
 {headers.map((field) => (
 <th
 key={field.label}
 scope="col"
 className="whitespace-nowrap px-5 py-4 text-left text-[13px] font-bold uppercase tracking-wide text-slate-900"
 >
 {field.label}
 </th>
 ))}
 
 </tr>
 </thead>
 
 <tbody>
 
 {section.records.map(
 (record, recordIndex) => (
 
 <tr
 key={recordIndex}
 className="border-b border-slate-100 transition-colors even:bg-slate-50/60 last:border-b-0 hover:bg-blue-50/70"
 >
 
 {headers.map(
 (field, fieldIndex) => {
 
 const fieldValue =
 record.fields.find(
 (item) =>
 item.label ===
 field.label,
 )?.value;
 
 // =================================================
 // ACTIONS
 // =================================================
 
 if (
 field.label ===
 "Actions" &&
 typeof fieldValue ===
 "object" &&
 fieldValue !== null
 ) {
 
 const action =
 fieldValue as DocumentAction;
 
 return (
 <td
 key={fieldIndex}
 className="px-4 py-3 text-center"
 >
 
 <div className="flex items-center justify-center gap-4">
 
 {/* =========================================
 VIEW ICON
 ========================================= */}
 
 {action.view && (
 <button
 type="button"
 onClick={() =>
 handleView(
 action,
 )
 }
 title="View document"
 className="text-slate-600 transition-colors hover:text-blue-600"
 >
 <Eye className="h-4 w-4" />
 </button>
 )}
 
 {/* =========================================
 DOWNLOAD ICON
 ========================================= */}
 
 {action.download && (
 <button
 type="button"
 onClick={() =>
 handleDownload(
 action,
 )
 }
 title="Download document"
 className="text-slate-600 transition-colors hover:text-green-600"
 >
 <Download className="h-4 w-4" />
 </button>
 )}
 
 </div>
 
 </td>
 );
 }
 
 // =================================================
 // NORMAL FIELD
 // =================================================
 
 return (
 <td
 key={fieldIndex}
 className="whitespace-nowrap px-5 py-4 text-[15px] font-medium text-slate-900"
 >
 {fieldValue !==
 undefined &&
 fieldValue !==
 null
 ? String(
 fieldValue,
 )
 : "-"}
 </td>
 );
 },
 )}
 
 </tr>
 
 ),
 )}
 
 </tbody>
 </table>
 </div>
 
 </CardContent>
 </Card>
 
 {/* =====================================================
 SAME DOCUMENT PREVIEW MODEL
 USED FOR BOTH VIEW AND DOWNLOAD
 ===================================================== */}
 
 {(previewUrl || previewError) && (
 <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-2 sm:p-4">
 <div
 className={`flex flex-col overflow-hidden bg-white shadow-2xl transition-all duration-200 ${
 isMaximized
 ? "h-screen w-screen max-h-none max-w-none rounded-none"
 : "h-[92vh] max-h-[950px] w-[96vw] max-w-6xl rounded-xl"
 }`}
 >
 
 {/* =================================================
 HEADER
 ================================================= */}
 
 {/* HEADER */}
 
<div className="flex items-center justify-between border-b px-4 py-3">
 <div className="min-w-0">
 <h2 className="text-sm font-semibold text-slate-800">
 Document Preview
 </h2>
 
 <p className="truncate text-xs text-slate-500">
 {previewFileName}
 </p>
 </div>
 
 <div className="flex shrink-0 items-center gap-3">
 
 {/* MAXIMIZE / MINIMIZE */}
 
 <button
 type="button"
 title={isMaximized ? "Minimize" : "Maximize"}
 onClick={() => setIsMaximized((previous) => !previous)}
 className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600"
 >
 {isMaximized ? (
 <Minimize2 className="h-5 w-5" />
 ) : (
 <Maximize2 className="h-5 w-5" />
 )}
 </button>
 
 {/* CLOSE */}
 
 <button
 type="button"
 title="Close"
 onClick={handleClosePreview}
 className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-red-600"
 >
 <X className="h-5 w-5" />
 </button>
 
 </div>
</div>
 {/* =================================================
 PDF PREVIEW
 ================================================= */}
 
 <div className="relative min-h-0 flex-1 overflow-hidden bg-slate-100">
 
 {previewError ? (
 <div className="flex h-full items-center justify-center text-sm text-red-500">
 Unable to preview document.
 </div>
 ) : (
 <iframe
 src={previewUrl ?? undefined}
 title="Document Preview"
 className="h-full w-full border-0"
 onError={() =>
 setPreviewError(true)
 }
 />
 )}
 
 </div>
 
 {/* =================================================
 FOOTER
 ================================================= */}
 
 <div className="flex justify-end border-t bg-white px-4 py-3">
 
 <button
 type="button"
 onClick={
 handleClosePreview
 }
 className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50"
 >
 Close
 </button>
 
 </div>
 
 </div>
 </div>
 )}
 </>
 );
}
