import noPunchesImage from "../../../../../assets/images/no punch image.png";
import UnavailableHoverCard from "@/features/admin/Time & Office/TimeOffice/components/UnavailableHoverCard";

export default function RequestStatus() {
  return (
    <UnavailableHoverCard>
      <div className="h-full rounded-xl border border-slate-200 bg-slate-50 p-5 shadow-sm font-[Urbanist]">
        <h3 className="mb-3 text-sm font-semibold text-slate-400 font-[Urbanist]">
          Request status
        </h3>

        <div className="flex flex-col items-center justify-center py-6 text-center font-[Urbanist]">
          <img
            src={noPunchesImage}
            alt="No Punch Requests"
            className="h-32 w-32 object-contain opacity-50 font-[Urbanist]"
          />

          <div className="mt-4 w-full rounded-lg bg-slate-100 py-2.5 text-sm font-semibold text-slate-400 font-[Urbanist]">
            No Punch Requests Found
          </div>
        </div>
      </div>
    </UnavailableHoverCard>
  );
}
