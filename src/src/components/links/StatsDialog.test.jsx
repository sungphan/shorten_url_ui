import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../../test/render.jsx";
const api = vi.hoisted(() => ({ getStats: vi.fn() }));
vi.mock("../../../api/url", () => ({ default: api }));
vi.mock("../Modal.jsx", () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock("./ClickChart.jsx", () => ({ default: () => null }));
import StatsDialog from "./StatsDialog.jsx";

it("hides the previous period while the new period loads", async () => {
  api.getStats.mockResolvedValueOnce({ data: { link: { short_code: "abc", click_count: 45 }, period_total: 42, days: [] } }).mockReturnValueOnce(new Promise(() => {}));
  renderWithApp(<StatsDialog link={{ short_code: "abc", short_url: "https://a.test/abc" }} open onOpenChange={() => {}} />);
  expect(await screen.findByText("42")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("tab", { name: "7d" }));
  expect(screen.queryByText("42")).not.toBeInTheDocument();
});
