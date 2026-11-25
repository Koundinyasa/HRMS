 
import { baseApi } from "@/app/baseApi";
 
import type {
  PendingLeaveRequestParams,
  PendingLeaveRequestsResponse,
} from "../types/requisition.types";
 
export interface LeaveActionRequest {
  approvalId: number;
  approverEmployeeId?: string;
  remarks?: string;
}
 
/** Body for POST /review/bulk-hierarchical-action (4 = approve, 5 = reject). */
export interface BulkLeaveActionRequest {
  approvalIds: number[];
  actionStatusId: 4 | 5;
  remarks?: string;
}

/** Summary returned by the bulk approve / reject endpoint. */
export interface BulkLeaveActionResponse {
  statusCode: number;
  successCount: number;
  failureCount: number;
  message: string;
}

export const requisitionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getPendingLeaveRequests: builder.mutation<
      PendingLeaveRequestsResponse,
      PendingLeaveRequestParams
    >({
      query: (body) => ({
        url: "/review/pendingleaverequests",
        method: "POST",
        body,
      }),
    }),
 
    approveLeaveRequests: builder.mutation<
      unknown,
      LeaveActionRequest
    >({
      query: (body) => ({
        url: "/review/approval",
        method: "POST",
        body: { ...body, actionStatusId: 4 },
      }),
      invalidatesTags: ["ApprovalSummary"],
    }),
 
    rejectLeaveRequests: builder.mutation<
      unknown,
      LeaveActionRequest
    >({
      query: (body) => ({
        url: "/review/approval",
        method: "POST",
        body: { ...body, actionStatusId: 5 },
      }),
      invalidatesTags: ["ApprovalSummary"],
    }),

    bulkLeaveAction: builder.mutation<
      BulkLeaveActionResponse,
      BulkLeaveActionRequest
    >({
      query: (body) => ({
        url: "/review/bulk-hierarchical-action",
        method: "POST",
        body,
      }),
      invalidatesTags: ["ApprovalSummary"],
    }),
  }),
});
 
export const {
  useGetPendingLeaveRequestsMutation,
  useApproveLeaveRequestsMutation,
  useRejectLeaveRequestsMutation,
  useBulkLeaveActionMutation,
} = requisitionApi;
 