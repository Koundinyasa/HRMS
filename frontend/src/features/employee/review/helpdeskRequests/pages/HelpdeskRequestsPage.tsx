import { useEffect, useState } from "react";

import ReviewPagination from "../../components/ReviewPagination";
import HelpdeskRequestDetails from "../components/HelpdeskRequestDetails";
import HelpdeskRequestModal from "../components/HelpdeskRequestModal";
import HelpdeskRequestsFilters from "../components/HelpdeskRequestsFilters";
import HelpdeskRequestsTable from "../components/HelpdeskRequestsTable";

import { useHelpdeskRequests } from "../hooks/useHelpdeskRequests";

import type {
  HelpdeskRequest,
} from "../types/helpdeskRequests.types";

const HelpdeskRequestsPage = () => {
  const {
    search,
    setSearch,
    requests,
    selectedIds,
    toggleSelection,
    toggleSelectAll,
    processSelectedAction,
    refetch,
    isLoading,
    isFetching,
    isError,
    isActionLoading,
  } = useHelpdeskRequests();

  const [detailsRequest, setDetailsRequest] =
    useState<HelpdeskRequest | null>(null);

  const [actionTarget, setActionTarget] = useState<
    "approve" | "reject" | null
  >(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(5);
  const pageCount = Math.max(1, Math.ceil(requests.length / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, pageCount);

  useEffect(() => {
    if (currentPage > pageCount) setCurrentPage(pageCount);
  }, [currentPage, pageCount]);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const openAction = (action: "approve" | "reject") => {
    if (selectedIds.length === 0) {
      return;
    }

    setActionTarget(action);
  };

  const handleConfirmAction = async (remarks?: string) => {
    if (!actionTarget) {
      return;
    }

    const succeeded = await processSelectedAction(actionTarget, remarks);
    if (succeeded) {
      setActionTarget(null);
    }
  };

  return (
    <div className="min-h-full w-full bg-[#f3f4fa] p-4 md:p-5">
      <div className="space-y-4">

        {/* Page Header */}
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-5">
          <div className="inline-block">
            <h1 className="text-[15px] font-medium text-[#0086d1]">
              Helpdesk Requests
            </h1>

            <div className="mt-2 h-[2px] w-[105px] bg-[#0086d1]" />
          </div>
        </div>

        {/* Search + Actions */}
        <HelpdeskRequestsFilters
          search={search}
          onSearchChange={handleSearchChange}
          onApprove={() => openAction("approve")}
          onReject={() => openAction("reject")}
          onRefresh={refetch}
          disableActions={
            selectedIds.length === 0 ||
            isActionLoading
          }
        />

        {/* Loading */}
        {(isLoading || isFetching) && (
          <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
            <p className="text-sm text-slate-500">
              Loading helpdesk requests...
            </p>
          </div>
        )}

        {/* Error */}
        {isError && (
          <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-4">
            <p className="text-sm text-red-500">
              Failed to load helpdesk requests.
            </p>
          </div>
        )}

        {/* Table */}
        {!isLoading && !isFetching && (
          <HelpdeskRequestsTable
            requests={requests}
            selectedIds={selectedIds}
            currentPage={safeCurrentPage}
            rowsPerPage={rowsPerPage}
            onToggle={toggleSelection}
            onToggleAll={toggleSelectAll}
            onView={(request) =>
              setDetailsRequest(request)
            }
          />
        )}

        {!isLoading && !isFetching && (
          <ReviewPagination
            totalItems={requests.length}
            currentPage={safeCurrentPage}
            rowsPerPage={rowsPerPage}
            onPageChange={setCurrentPage}
            onRowsPerPageChange={(size) => {
              setRowsPerPage(size);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* Details Modal */}
      {detailsRequest && (
        <HelpdeskRequestDetails
          request={detailsRequest}
          onClose={() =>
            setDetailsRequest(null)
          }
        />
      )}

      {/* Approval/rejection modal */}
      {actionTarget && (
        <HelpdeskRequestModal
          request={
            selectedIds.length === 1
              ? requests.find((request) => request.id === selectedIds[0])
              : undefined
          }
          requestCount={selectedIds.length}
          action={actionTarget}
          loading={isActionLoading}
          onClose={() =>
            setActionTarget(null)
          }
          onConfirm={handleConfirmAction}
        />
      )}
    </div>
  );
};

export default HelpdeskRequestsPage;