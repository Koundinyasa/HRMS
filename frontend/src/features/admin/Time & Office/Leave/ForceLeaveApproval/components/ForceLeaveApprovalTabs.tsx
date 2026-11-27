import { Button } from "@/components/ui/button";
import type { ForceLeaveApprovalTabsProps } from "../types/forceapproval.types";

const ForceLeaveApprovalTabs = ({
  activeTab,
  onTabChange,
}: ForceLeaveApprovalTabsProps) => {
  return (
    <div className="grid w-full min-w-0 grid-cols-2 items-center gap-1 rounded-lg bg-[#F1F2F6] p-1.5 font-[Urbanist]">

      {/* Applied Leave */}

      <Button variant="ghost"
        type="button"
        onClick={() =>
          onTabChange("applied")
        }
        className={`w-full min-w-0 whitespace-normal break-words rounded-md px-1 py-2 text-center text-xs font-medium leading-tight transition sm:px-5 sm:py-2.5 sm:text-base ${
          activeTab === "applied"
            ? "bg-[#f8e4df] text-[#9a5547]"
            : "bg-transparent text-[#27364F]"
        }`}
      >
        Applied Leave
      </Button>


      <Button variant="ghost"
        type="button"
        onClick={() => onTabChange("cancellation")}
        className={`w-full min-w-0 whitespace-normal break-words rounded-md px-1 py-2 text-center text-xs font-medium leading-tight transition sm:px-5 sm:py-2.5 sm:text-base ${
          activeTab === "cancellation"
            ? "bg-[#f8e4df] text-[#9a5547]"
            : "bg-transparent text-[#27364F]"
        }`}
      >
        Leave Cancellation
      </Button>

    </div>
  );
};

export default ForceLeaveApprovalTabs;
