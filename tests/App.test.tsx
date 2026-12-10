// @vitest-environment jsdom
// Page test: the server calls are replaced by fakes (vi.mock), so the test runs without a server.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";

vi.mock("../src/api", () => ({
  fetchItems: vi.fn(async () => [{ id: 1, title: "Existing item", created_at: "" }]),
  createItem: vi.fn(async (title: string) => ({ id: 2, title, created_at: "" })),
}));

afterEach(cleanup);

describe("App", () => {
  it("shows the items from the server", async () => {
    render(<App />);
    expect(await screen.findByText("Existing item")).toBeTruthy();
  });

  it("adds an item from the form", async () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("New item"), { target: { value: "New one" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByText("New one")).toBeTruthy();
  });
});
