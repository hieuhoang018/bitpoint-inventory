import { AxiosError, type AxiosAdapter } from "axios";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import { api } from "../../src/shared/api/client";

/** Existing HTTP fixtures feed Axios at its adapter boundary, never production code. */
export const fixtureAdapter: AxiosAdapter = async (config) => {
  const response = await fetch(`${config.baseURL ?? ""}${config.url}`, {
    method: config.method?.toUpperCase(),
    body: config.data,
    signal: config.signal as AbortSignal,
    headers: config.headers.toJSON() as Record<string, string>,
  });
  const result = {
    data: await response.text(),
    status: response.status,
    statusText: response.statusText,
    headers: {},
    config,
  };
  if (!response.ok)
    throw new AxiosError("HTTP failure", undefined, config, {}, result);
  return result;
};

export function queryWrapper(client = new QueryClient()) {
  return function Wrapper({ children }: { readonly children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

export function installFixtureAdapter() {
  const original = api.defaults.adapter;
  api.defaults.adapter = fixtureAdapter;
  return () => {
    api.defaults.adapter = original;
  };
}
