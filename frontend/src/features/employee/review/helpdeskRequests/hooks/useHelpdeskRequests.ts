import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  useGetPendingHelpdeskRequestsQuery,
  useProcessHelpdeskRequestMutation,
} from "../api/helpdeskRequestsApi";
import type { HelpdeskRequest } from "../types/helpdeskRequests.types";

const ACTION_STATUS = {
  APPROVED: 4,
  REJECTED: 5,
} as const;

const matchesDateSearch = (date: string | undefined, searchValue: string): boolean => {
  if (!date) return false;

  const normalizedSearch = searchValue
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  if (!normalizedSearch) return false;

  const parsedDate = new Date(date);
  const displayDate = Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleDateString("en-GB");
  const normalizedDate = `${date} ${displayDate}`
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  return normalizedDate.includes(normalizedSearch);
};

const getErrorMessage = (error: unknown): string | undefined => {
  if (!error || typeof error !== "object" || !("data" in error)) {
    return undefined;
  }

  const data = error.data;
  if (!data || typeof data !== "object") {
    return undefined;
  }

  const response = data as { message?: unknown; Message?: unknown };
  const message = response.message ?? response.Message;
  return typeof message === "string" && message.trim()
    ? message
    : undefined;
};

export const useHelpdeskRequests = () => {
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);
  const {
    data: requests = [],
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetPendingHelpdeskRequestsQuery(undefined, {
    refetchOnFocus: true,
    refetchOnMountOrArgChange: true,
  });
  const [processRequest, { isLoading: isActionLoading }] =
    useProcessHelpdeskRequestMutation();

  const filteredRequests = useMemo(() => {
    const searchValue = search.trim().toLowerCase();
    if (!searchValue) {
      return requests;
    }

    return requests.filter((request) =>
      [
        request.requestId,
        request.employeeName,
        request.category,
        request.subject,
        request.status,
      ].some((value) => value?.toLowerCase().includes(searchValue)) ||
      matchesDateSearch(request.createdDate, searchValue),
    );
  }, [requests, search]);

  // Only one request can be selected at a time.
  const toggleSelection = (id: string | number) => {
    setSelectedIds((previous) => (previous.includes(id) ? [] : [id]));
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredRequests.map((request) => request.id);
    const allVisibleSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id));

    setSelectedIds((previous) =>
      allVisibleSelected
        ? previous.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...previous, ...visibleIds])),
    );
  };

  const processSelectedAction = async (
    action: "approve" | "reject",
    remarks?: string,
  ): Promise<boolean> => {
    if (!remarks?.trim()) {
      toast.error(
        action === "approve"
          ? "Please provide approval remarks."
          : "Please provide a reason for rejection.",
      );
      return false;
    }

    if (selectedIds.length === 0) {
      toast.error("Select at least one helpdesk ticket to process.");
      return false;
    }

    const selectedRequests = selectedIds
      .map((id) => requests.find((request) => request.id === id))
      .filter(
        (request): request is HelpdeskRequest => request !== undefined,
      );

    if (selectedRequests.length !== selectedIds.length) {
      toast.error("One or more selected tickets are unavailable. Refresh and try again.");
      return false;
    }

    const hasInvalidId = selectedRequests.some(
      (request) =>
        typeof request.id !== "number" && !/^\d+$/.test(String(request.id)),
    );
    if (hasInvalidId) {
      toast.error("One or more selected tickets have invalid IDs and cannot be processed.");
      return false;
    }

    let processedCount = 0;
    try {
      for (const request of selectedRequests) {
        await processRequest({
          ticketId: Number(request.id),
          actionStatusId:
            action === "approve"
              ? ACTION_STATUS.APPROVED
              : ACTION_STATUS.REJECTED,
          remarks: remarks.trim(),
        }).unwrap();
        processedCount += 1;
      }

      const ticketLabel = selectedRequests.length === 1 ? "ticket" : "tickets";
      toast.success(
        `${selectedRequests.length} ${ticketLabel} ${action === "approve" ? "approved" : "rejected"}.`,
      );
      setSelectedIds([]);
      return true;
    } catch (error) {
      const partialSuccessMessage =
        processedCount > 0
          ? `${processedCount} of ${selectedRequests.length} selected tickets were processed before an error. `
          : "";
      const fallbackMessage =
        getErrorMessage(error) ||
        `Unable to ${action} the selected tickets. Please try again.`;
      toast.error(`${partialSuccessMessage}${fallbackMessage}`);
      return false;
    }
  };

  return {
    search,
    setSearch,
    requests: filteredRequests,
    selectedIds,
    toggleSelection,
    toggleSelectAll,
    processSelectedAction,
    refetch,
    isLoading,
    isFetching,
    isError,
    isActionLoading,
  };
};
