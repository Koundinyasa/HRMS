import { useMemo, useState } from "react";

import {
  useApproveResignationRequestMutation,
  useGetResignationRequestsQuery,
  useRejectResignationRequestMutation,
} from "../api/resignationRequestApi";

import type {
  ResignationRequest,
} from "../types/resignationRequest.types";
import { SEPARATION_ACTION_STATUS } from "../types/resignationRequest.types";

const getApiErrorMessage = (error: unknown): string | undefined => {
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

const matchesDateSearch = (date: string, searchValue: string): boolean => {
  const parsedDate = new Date(date);
  const displayDate = Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleDateString("en-GB");
  const normalizedSearch = searchValue.replace(/[^a-z0-9]/g, "");
  if (!normalizedSearch) return false;

  const normalizedDate = `${date} ${displayDate}`
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  return normalizedDate.includes(normalizedSearch);
};

export const useResignationRequest = () => {
  const [search, setSearch] = useState("");
  const [selectedRequest, setSelectedRequest] =
    useState<ResignationRequest | null>(null);

  const [selectedIds, setSelectedIds] = useState<Array<string | number>>([]);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetResignationRequestsQuery();

  const [approveRequest, { isLoading: isApproving }] =
    useApproveResignationRequestMutation();

  const [rejectRequest, { isLoading: isRejecting }] =
    useRejectResignationRequestMutation();

  const requests = useMemo(() => data ?? [], [data]);

  const filteredRequests = useMemo(() => {
    if (!search.trim()) {
      return requests;
    }

    const searchValue = search.toLowerCase().trim();

    return requests.filter((item) => {
      return (
        item.requestId?.toLowerCase().includes(searchValue) ||
        item.employeeName?.toLowerCase().includes(searchValue) ||
        item.reason?.toLowerCase().includes(searchValue) ||
        item.status?.toLowerCase().includes(searchValue) ||
        matchesDateSearch(item.resignationDate, searchValue) ||
        matchesDateSearch(item.lastWorkingDate, searchValue)
      );
    });
  }, [requests, search]);

  // Only one request can be selected at a time.
  const toggleSelection = (id: string | number) => {
    setSelectedIds((previous) => (previous.includes(id) ? [] : [id]));
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredRequests.map((item) => item.id);
    const allVisibleSelected =
      visibleIds.length > 0 &&
      visibleIds.every((id) => selectedIds.includes(id));

    setSelectedIds((previous) =>
      allVisibleSelected
        ? previous.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...previous, ...visibleIds])),
    );
  };

  const approveSelected = async () => {
    for (const id of selectedIds) {
      const request = requests.find((item) => item.id === id);
      if (!request) {
        throw new Error(`Resignation request ${id} was not found.`);
      }
      if (!request.stageOrder) {
        throw new Error(`Resignation request ${id} is missing its approval stage.`);
      }
      await approveRequest({
        resignationId: Number(id),
        stageOrder: request.stageOrder,
        actionStatus: SEPARATION_ACTION_STATUS.APPROVED,
        remarks: "Approved",
      }).unwrap();
    }

    setSelectedIds([]);
  };

  const rejectSelected = async (remarks?: string) => {
    if (!remarks?.trim()) {
      throw new Error("Please enter your reason for rejecting this request.");
    }

    if (selectedIds.length === 0) {
      throw new Error("Select at least one resignation request to reject.");
    }

    const selectedRequests = selectedIds
      .map((id) => requests.find((item) => item.id === id))
      .filter(
        (request): request is ResignationRequest => request !== undefined,
      );

    if (selectedRequests.length !== selectedIds.length) {
      throw new Error(
        "One or more selected resignation requests are unavailable. Refresh and try again.",
      );
    }

    const rejectionTargets: Array<{
      resignationId: number;
      stageOrder: number;
    }> = [];
    for (const request of selectedRequests) {
      const resignationId = Number(request.id);
      const stageOrder = request.stageOrder;
      if (
        !Number.isInteger(resignationId) ||
        resignationId <= 0 ||
        typeof stageOrder !== "number" ||
        !Number.isInteger(stageOrder) ||
        stageOrder <= 0
      ) {
        throw new Error(
          `Resignation request ${request.requestId || request.id} has invalid approval details and cannot be rejected.`,
        );
      }

      rejectionTargets.push({ resignationId, stageOrder });
    }

    let rejectedCount = 0;
    try {
      for (const target of rejectionTargets) {
        await rejectRequest({
          resignationId: target.resignationId,
          stageOrder: target.stageOrder,
          actionStatus: SEPARATION_ACTION_STATUS.REJECTED,
          remarks: remarks.trim(),
        }).unwrap();
        rejectedCount += 1;
      }
    } catch (error) {
      const partialSuccessMessage =
        rejectedCount > 0
          ? `${rejectedCount} of ${selectedRequests.length} selected requests were rejected before an error. `
          : "";
      const fallbackMessage =
        getApiErrorMessage(error) ||
        "Unable to reject the selected resignation requests. Please try again.";
      throw new Error(`${partialSuccessMessage}${fallbackMessage}`, {
        cause: error,
      });
    }

    setSelectedIds([]);
  };

  return {
    search,
    setSearch,

    requests: filteredRequests,

    selectedIds,
    selectedRequest,
    setSelectedRequest,

    toggleSelection,
    toggleSelectAll,

    approveSelected,
    rejectSelected,

    refetch,

    isLoading,
    isFetching,
    isError,
    error,

    isApproving,
    isRejecting,

    isActionLoading: isApproving || isRejecting,
  };
};