import { useEffect, useState } from "react";
import { toast } from "react-toastify";

import ReviewPagination from "../../components/ReviewPagination";
import ResignationRequestDetails from "../components/ResignationRequestDetails";
import ResignationRequestFilters from "../components/ResignationRequestFilters";
import ResignationRequestModal from "../components/ResignationRequestModal";
import ResignationRequestTable from "../components/ResignationRequestTable";
import { RESIGNATION_REQUEST_MESSAGES } from "../constants/resignationRequestConstants";

import { useResignationRequest } from "../hooks/useResignationRequest";

import type {
  ResignationRequest,
} from "../types/resignationRequest.types";

const ResignationRequestPage = () => {
  const {
    search,
    setSearch,
    requests,
    selectedIds,
    toggleSelection,
    toggleSelectAll,
    approveSelected,
    rejectSelected,
    refetch,
    isLoading,
    isFetching,
    isError,
    isActionLoading,
  } = useResignationRequest();

  const [detailsRequest, setDetailsRequest] =
    useState<ResignationRequest | null>(null);

  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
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

  const handleApprove = async () => {
    try {
      await approveSelected();
      toast.success(RESIGNATION_REQUEST_MESSAGES.APPROVE_SUCCESS);
    } catch (error) {
      console.error("Resignation approval failed:", error);
      toast.error(RESIGNATION_REQUEST_MESSAGES.APPROVE_ERROR);
    }
  };

  const handleRejectConfirm = async (remarks?: string) => {
    if (!remarks?.trim()) {
      toast.error("Please enter your reason for rejecting this request.");
      return;
    }

    try {
      await rejectSelected(remarks);
      toast.success(RESIGNATION_REQUEST_MESSAGES.REJECT_SUCCESS);

      setIsRejectModalOpen(false);
    } catch (error) {
      console.error("Resignation rejection failed:", error);
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : RESIGNATION_REQUEST_MESSAGES.REJECT_ERROR,
      );
    }
  };

  const openRejectModal = () => {
    if (selectedIds.length === 0) {
      return;
    }

    setIsRejectModalOpen(true);
  };

  return (
    <div className="min-h-full w-full bg-[#f3f4fa] p-4 md:p-5">
      {/* Main white content */}
      <div className="space-y-4">
        {/* Page title */}
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-5">
          <div className="inline-block">
            <h1 className="text-[15px] font-medium text-[#0086d1]">
              Resignation Requests
            </h1>

            <div className="mt-2 h-[2px] w-[102px] bg-[#0086d1]" />
          </div>
        </div>

        {/* Search and action area */}
        <ResignationRequestFilters
          search={search}
          onSearchChange={handleSearchChange}
          onApprove={() => void handleApprove()}
          onReject={openRejectModal}
          onRefresh={refetch}
          disableActions={selectedIds.length === 0 || isActionLoading}
        />

        {/* Loading */}
        {isLoading || isFetching ? (
          <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
            <p className="text-sm text-slate-500">
              Loading resignation requests...
            </p>
          </div>
        ) : null}

        {/* Error */}
        {isError && (
          <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-4">
            <p className="text-sm text-red-500">
              Failed to load resignation requests.
            </p>
          </div>
        )}

        {/* Table */}
        {!isLoading && !isFetching && (
          <ResignationRequestTable
            requests={requests}
            selectedIds={selectedIds}
            currentPage={safeCurrentPage}
            rowsPerPage={rowsPerPage}
            onToggle={toggleSelection}
            onToggleAll={toggleSelectAll}
            onView={(request) => setDetailsRequest(request)}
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

      {/* Details modal */}
      {detailsRequest && (
        <ResignationRequestDetails
          request={detailsRequest}
          onClose={() => setDetailsRequest(null)}
        />
      )}

      {/* Approve / Reject modal */}
      {isRejectModalOpen && (
        <ResignationRequestModal
          request={
            selectedIds.length === 1
              ? requests.find((request) => request.id === selectedIds[0])
              : undefined
          }
          requestCount={selectedIds.length}
          action="reject"
          loading={isActionLoading}
          onClose={() => {
            setIsRejectModalOpen(false);
          }}
          onConfirm={handleRejectConfirm}
        />
      )}
    </div>
  );
};

export default ResignationRequestPage;
