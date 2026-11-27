import { baseApi } from "@/app/baseApi";

import type { ProfileInfoResponse } from "../types/profile.types";

export const profileApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProfileInfo: builder.query<
      ProfileInfoResponse,
      void
    >({
      query: () => ({
        url: "/employee/profile/info",
        method: "GET",
        cache: "no-store" as RequestCache,
      }),
    }),
  }),
});

export const { useGetProfileInfoQuery, } = profileApi;