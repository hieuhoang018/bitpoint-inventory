import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  SearchControl,
  type SearchControlProps,
} from "../../src/shared/ui/SearchControl/SearchControl";

afterEach(cleanup);
function setup(overrides: Partial<SearchControlProps> = {}) {
  const props: SearchControlProps = {
    keyword: "",
    query: "",
    mode: "all",
    onChange: vi.fn(),
    onModeChange: vi.fn(),
    onCommit: vi.fn(),
    onClearInput: vi.fn(),
    onClearFilters: vi.fn(),
    onClearSearch: vi.fn(),
    onClearAll: vi.fn(),
    ...overrides,
  };
  render(<SearchControl {...props} />);
  return props;
}
describe("SearchControl", () => {
  it("labels search/mode, emits textual input, and commits through one form submit path", () => {
    const props = setup();
    const input = screen.getByLabelText("Search text input");
    fireEvent.change(input, { target: { value: "00123" } });
    expect(props.onChange).toHaveBeenCalledWith("00123");
    fireEvent.change(screen.getByLabelText("Search by"), {
      target: { value: "barcode" },
    });
    expect(props.onModeChange).toHaveBeenCalledWith("barcode");
    fireEvent.submit(input.closest("form")!);
    expect(props.onCommit).toHaveBeenCalledTimes(1);
  });

  it("offers independent clear actions and restores search focus", () => {
    const props = setup({ query: "00123", hasFilters: true });
    for (const [name, callback] of [
      ["Clear input", props.onClearInput],
      ["Clear search", props.onClearSearch],
      ["Clear filters", props.onClearFilters],
      ["Clear search and filters", props.onClearAll],
    ] as const) {
      fireEvent.click(screen.getByRole("button", { name, exact: true }));
      expect(callback).toHaveBeenCalledTimes(1);
      expect(document.activeElement).toBe(
        screen.getByLabelText("Search text input"),
      );
    }
  });

  it("offers a scope-preserving reset and does not call sorting a location filter", () => {
    setup({ warehouseScoped: true, hasFilters: true });
    expect(
      screen.queryByRole("button", { name: "Clear filters", exact: true }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: "Clear search and shelf filters" }),
    ).toBeTruthy();
  });

  it("disables all search inputs and actions during unavailable/pending presentations", () => {
    setup({ busy: true, hasFilters: true, query: "text" });
    for (const control of document.querySelectorAll<
      HTMLInputElement | HTMLButtonElement | HTMLSelectElement
    >("input, select, button")) {
      expect(control.disabled).toBe(true);
    }
  });
});
