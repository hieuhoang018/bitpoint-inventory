import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SearchControl } from "../../src/shared/ui/SearchControl/SearchControl";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderSearchControl(
  overrides: Partial<React.ComponentProps<typeof SearchControl>> = {},
) {
  const props: React.ComponentProps<typeof SearchControl> = {
    warehouses: [
      {
        id: "w1",
        name: "Main Warehouse",
      },
    ],
    shelfRows: [
      {
        value: "A",
        label: "Row A",
        unavailable: false,
      },
    ],
    warehouseId: null,
    shelfRow: null,
    keyword: "",
    query: "",
    mode: "all",
    sort: "name-asc",
    busy: false,
    disabled: false,
    onChange: vi.fn(),
    onModeChange: vi.fn(),
    onWarehouseChange: vi.fn(),
    onShelfRowChange: vi.fn(),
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
  it("renders search input", () => {
    renderSearchControl();

    expect(
      screen.getByLabelText("Search text input"),
    ).toBeTruthy();
  });

  it("calls onChange when typing", () => {
    const props = renderSearchControl();

    fireEvent.change(
      screen.getByLabelText("Search text input"),
      {
        target: { value: "cable" },
      },
    );

    expect(props.onChange).toHaveBeenCalledWith(
      "cable",
    );
  });

  it("calls onCommit when search button is clicked", () => {
    const props = renderSearchControl();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Search",
      }),
    );

    expect(props.onCommit).toHaveBeenCalledTimes(1);
  });

  it("calls onCommit when Enter is pressed", () => {
    const props = renderSearchControl();

    fireEvent.keyDown(
      screen.getByLabelText("Search text input"),
      {
        key: "Enter",
      },
    );

    expect(props.onCommit).toHaveBeenCalledTimes(1);
  });

  it("calls onClearInput", () => {
    const props = renderSearchControl();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Clear input",
      }),
    );

    expect(props.onClearInput).toHaveBeenCalledTimes(1);
  });

  it("calls onModeChange", () => {
    const props = renderSearchControl();

    const selects =
      screen.getAllByRole("combobox");

    fireEvent.change(selects[0], {
      target: { value: "barcode" },
    });

    expect(props.onModeChange).toHaveBeenCalledWith(
      "barcode",
    );
  });

  it("calls onWarehouseChange", () => {
    const props = renderSearchControl();

    const selects =
      screen.getAllByRole("combobox");

    fireEvent.change(selects[1], {
      target: { value: "w1" },
    });

    expect(
      props.onWarehouseChange,
    ).toHaveBeenCalledWith("w1");
  });

  it("calls onShelfRowChange", () => {
    const props = renderSearchControl({
      warehouseId: "w1",
    });

    const selects =
      screen.getAllByRole("combobox");

    fireEvent.change(selects[2], {
      target: { value: "A" },
    });

    expect(
      props.onShelfRowChange,
    ).toHaveBeenCalledWith("A");
  });

  it("disables shelf row select when no warehouse is selected", () => {
    renderSearchControl({
      warehouseId: null,
    });

    const selects =
      screen.getAllByRole("combobox");

    const shelfSelect =
      selects[2] as HTMLSelectElement;

    expect(shelfSelect.disabled).toBe(true);
  });

  it("enables shelf row select when warehouse is selected", () => {
    renderSearchControl({
      warehouseId: "w1",
    });

    const selects =
      screen.getAllByRole("combobox");

    const shelfSelect =
      selects[2] as HTMLSelectElement;

    expect(shelfSelect.disabled).toBe(false);
  });

  it("shows no clear buttons by default", () => {
    renderSearchControl();

    expect(
      screen.queryByText("Clear search"),
    ).toBeNull();

    expect(
      screen.queryByText("Clear filters"),
    ).toBeNull();

    expect(
      screen.queryByText(
        "Clear search and filters",
      ),
    ).toBeNull();
  });

  it("shows Clear search when a query exists", () => {
    renderSearchControl({
      query: "cable",
    });

    expect(
      screen.getByText("Clear search"),
    ).toBeTruthy();

    expect(
      screen.queryByText("Clear filters"),
    ).toBeNull();
  });

  it("shows Clear filters when warehouse filter exists", () => {
    renderSearchControl({
      warehouseId: "w1",
    });

    expect(
      screen.getByText("Clear filters"),
    ).toBeTruthy();

    expect(
      screen.queryByText("Clear search"),
    ).toBeNull();
  });

  it("shows Clear filters when shelf filter exists", () => {
    renderSearchControl({
      warehouseId: "w1",
      shelfRow: "A",
    });

    expect(
      screen.getByText("Clear filters"),
    ).toBeTruthy();
  });

  it("shows Clear filters when mode differs from default", () => {
    renderSearchControl({
      mode: "barcode",
    });

    expect(
      screen.getByText("Clear filters"),
    ).toBeTruthy();
  });

  it("shows Clear filters when sort differs from default", () => {
    renderSearchControl({
      sort: "name-desc",
    });

    expect(
      screen.getByText("Clear filters"),
    ).toBeTruthy();
  });

  it("shows all clear actions when search and filters exist", () => {
    renderSearchControl({
      query: "cable",
      warehouseId: "w1",
    });

    expect(
      screen.getByText("Clear search"),
    ).toBeTruthy();

    expect(
      screen.getByText("Clear filters"),
    ).toBeTruthy();

    expect(
      screen.getByText(
        "Clear search and filters",
      ),
    ).toBeTruthy();
  });

  it("calls onClearSearch", () => {
    const props = renderSearchControl({
      query: "cable",
    });

    fireEvent.click(
      screen.getByText("Clear search"),
    );

    expect(
      props.onClearSearch,
    ).toHaveBeenCalledTimes(1);
  });

  it("calls onClearFilters", () => {
    const props = renderSearchControl({
      warehouseId: "w1",
    });

    fireEvent.click(
      screen.getByText("Clear filters"),
    );

    expect(
      props.onClearFilters,
    ).toHaveBeenCalledTimes(1);
  });

  it("calls onClearAll", () => {
    const props = renderSearchControl({
      query: "cable",
      warehouseId: "w1",
    });

    fireEvent.click(
      screen.getByText(
        "Clear search and filters",
      ),
    );

    expect(
      props.onClearAll,
    ).toHaveBeenCalledTimes(1);
  });

  it("disables search controls when busy", () => {
    renderSearchControl({
      busy: true,
    });

    const searchButton =
      screen.getByRole("button", {
        name: "Search",
      });

    expect(
      (searchButton as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("disables search controls when disabled", () => {
    renderSearchControl({
      disabled: true,
    });

    const searchButton =
      screen.getByRole("button", {
        name: "Search",
      });

    expect(
      (searchButton as HTMLButtonElement).disabled,
    ).toBe(true);
  });
});