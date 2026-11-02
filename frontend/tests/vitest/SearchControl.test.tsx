import assert from "node:assert/strict";
import React from "react";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";

import { SearchControl } from "../../src/shared/ui/SearchControl/SearchControl";

const onChange = vi.fn();
const onModeChange = vi.fn();
const onWarehouseChange = vi.fn();
const onShelfRowChange = vi.fn();
const onCommit = vi.fn();
const onClear = vi.fn();
const onClearInput = vi.fn();

// npx vitest tests/SearchControl.test.tsx

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

function renderControl() {
  render(
    <SearchControl
      warehouses={[
        {
          id: "1",
          name: "Warehouse A",
        } as any,
        {
          id: "2",
          name: "Warehouse B",
        } as any,
      ]}
      shelfRows={[
        {
          value: "A",
          label: "A",
        },
        {
          value: "B",
          label: "B",
        },
      ]}
      warehouseId={null}
      shelfRow={null}
      keyword="Cable"
      mode="all"
      onChange={onChange}
      onModeChange={onModeChange}
      onWarehouseChange={onWarehouseChange}
      onShelfRowChange={onShelfRowChange}
      onCommit={onCommit}
      onClear={onClear}
      onClearInput={onClearInput}
    />,
  );
}

describe("SearchControl", () => {
  it("renders current keyword", () => {
    renderControl();

    const input = screen.getByPlaceholderText(
      "Search by item, nickname, or barcode...",
    ) as HTMLInputElement;

    assert.equal(input.value, "Cable");
  });

  it("calls onChange when typing", () => {
    renderControl();

    const input = screen.getByPlaceholderText(
      "Search by item, nickname, or barcode...",
    );

    fireEvent.change(input, {
      target: { value: "Laptop" },
    });

    assert.equal(onChange.mock.calls.length, 1);
    assert.equal(onChange.mock.calls[0][0], "Laptop");
  });

  it("calls onCommit when search button is clicked", () => {
    renderControl();

    fireEvent.click(screen.getByLabelText("Search"));

    assert.equal(onCommit.mock.calls.length, 1);
  });

  it("calls onCommit when Enter is pressed", () => {
    renderControl();

    const input = screen.getByPlaceholderText(
      "Search by item, nickname, or barcode...",
    );

    fireEvent.keyDown(input, {
      key: "Enter",
    });

    assert.equal(onCommit.mock.calls.length, 1);
  });

  it("calls onClearInput", () => {
    renderControl();

    fireEvent.click(screen.getByLabelText("Clear input"));

    assert.equal(onClearInput.mock.calls.length, 1);
  });

  it("changes search mode", () => {
    renderControl();

    const selects = screen.getAllByRole("combobox");

    fireEvent.change(selects[0], {
      target: { value: "name" },
    });

    assert.equal(onModeChange.mock.calls.length, 1);
    assert.equal(onModeChange.mock.calls[0][0], "name");
  });

  it("changes warehouse", () => {
    renderControl();

    const selects = screen.getAllByRole("combobox");

    fireEvent.change(selects[1], {
      target: { value: "2" },
    });

    assert.equal(onWarehouseChange.mock.calls.length, 1);
    assert.equal(onWarehouseChange.mock.calls[0][0], "2");
  });

  it("passes null when warehouse is cleared", () => {
    renderControl();

    const selects = screen.getAllByRole("combobox");

    fireEvent.change(selects[1], {
      target: { value: "" },
    });

    assert.equal(onWarehouseChange.mock.calls[0][0], null);
  });

  it("changes shelf row", () => {
    renderControl();

    const selects = screen.getAllByRole("combobox");

    fireEvent.change(selects[2], {
      target: { value: "B" },
    });

    assert.equal(onShelfRowChange.mock.calls.length, 1);
    assert.equal(onShelfRowChange.mock.calls[0][0], "B");
  });

  it("passes null when shelf row is cleared", () => {
    renderControl();

    const selects = screen.getAllByRole("combobox");

    fireEvent.change(selects[2], {
      target: { value: "" },
    });

    assert.equal(onShelfRowChange.mock.calls[0][0], null);
  });

  it("disables buttons when busy", () => {
    render(
      <SearchControl
        warehouseId={null}
        shelfRow={null}
        keyword=""
        mode="all"
        busy
        onChange={onChange}
        onModeChange={onModeChange}
        onWarehouseChange={onWarehouseChange}
        onShelfRowChange={onShelfRowChange}
        onCommit={onCommit}
        onClear={onClear}
        onClearInput={onClearInput}
      />,
    );

    const searchButton = screen.getByLabelText("Search");
    const clearButton = screen.getByLabelText("Clear input");

    assert.ok((searchButton as HTMLButtonElement).disabled);
    assert.ok((clearButton as HTMLButtonElement).disabled);
  });

  it("disables buttons when disabled", () => {
    render(
      <SearchControl
        warehouseId={null}
        shelfRow={null}
        keyword=""
        mode="all"
        disabled
        onChange={onChange}
        onModeChange={onModeChange}
        onWarehouseChange={onWarehouseChange}
        onShelfRowChange={onShelfRowChange}
        onCommit={onCommit}
        onClear={onClear}
        onClearInput={onClearInput}
      />,
    );

    const searchButton = screen.getByLabelText("Search");
    const clearButton = screen.getByLabelText("Clear input");

    assert.ok((searchButton as HTMLButtonElement).disabled);
    assert.ok((clearButton as HTMLButtonElement).disabled);
  });
});