import {
  useApproveLeavesMutation as useApproveLeavesApiMutation,
  useCancelApprovedLeavesMutation as useCancelApprovedLeavesApiMutation,
  useGetApprovedLeaveApplicationsQuery as useGetApprovedLeaveApplicationsApiQuery,
  useGetForceLeaveApprovalDropdownsQuery as useGetForceLeaveApprovalDropdownsApiQuery,
  useGetForceLeaveApprovalsQuery as useGetForceLeaveApprovalsApiQuery,
  useRejectLeavesMutation as useRejectLeavesApiMutation,
} from "../api/forceleaveapprovalApi";
import type { LeaveApprovalQuery } from "../types/forceapproval.types";

export const useForceLeaveApprovalDropdowns = () =>
  useGetForceLeaveApprovalDropdownsApiQuery();

export const useForceLeaveApprovals = (query: LeaveApprovalQuery) => {
  const appliedQuery = useGetForceLeaveApprovalsApiQuery(query, {
    skip: query.viewType !== "applied",
  });
  const cancellationQuery = useGetApprovedLeaveApplicationsApiQuery(query, {
    skip: query.viewType !== "cancellation",
  });

  return query.viewType === "cancellation" ? cancellationQuery : appliedQuery;
};

export const useApproveForceLeaveApprovals = () =>
  useApproveLeavesApiMutation();

export const useRejectForceLeaveApprovals = () =>
  useRejectLeavesApiMutation();

export const useCancelApprovedForceLeaveApprovals = () =>
  useCancelApprovedLeavesApiMutation();
