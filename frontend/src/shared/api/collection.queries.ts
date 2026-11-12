import { queryOptions } from "@tanstack/react-query";
import { requestApi, invalidResponse } from "./request";
import { ApiRequestError } from "./errors";

const readOptions = {
    staleTime: 30_000,
    gcTime: 300_000,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: true,
} as const;

export function collectionOptions(url: string) {
    return queryOptions<readonly unknown[], ApiRequestError>({
        ...readOptions,
        queryKey: ["collection", url],
        queryFn: async ({ signal }) => {
            const operation = `GET ${url}`;

            const data = await requestApi({
                path: url,
                method: "GET",
                expectedStatus: 200,
                response: "json",
                signal
            })

            if (!Array.isArray(data)) {
                throw invalidResponse(operation);
            }

            return data as readonly unknown[];
        }
    });
}