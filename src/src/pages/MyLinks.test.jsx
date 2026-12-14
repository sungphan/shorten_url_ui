import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Toast } from "@base-ui/react/toast";
import { Tooltip } from "@base-ui/react/tooltip";
import { AuthContext } from "../../context/AuthContext.js";
import { renderWithApp } from "../test/render.jsx";

const api = vi.hoisted(() => ({ getMyLinks: vi.fn(), deleteLink: vi.fn(), updateLink: vi.fn(), getStats: vi.fn() }));
vi.mock("../../api/url", () => ({ default: api }));
vi.mock("../components/Navbar", () => ({ default: () => null }));
vi.mock("../components/links/EditLinkDialog.jsx", () => ({ default: ({ open, link, onSaved }) => open ? <button onClick={() => onSaved(link, { ...link, long_url: "https://new.test" })}>Save mock edit</button> : null }));

const { default: MyLinks } = await import("./MyLinks.jsx");

function renderPage(route = "/links") {
  return renderWithApp(
    <AuthContext.Provider value={{ isLogined: true, user: null, logout() {}, authenticate() {}, startVerification() {} }}>
      <Toast.Provider>
        <Tooltip.Provider>
          <MyLinks />
        </Tooltip.Provider>
      </Toast.Provider>
    </AuthContext.Provider>,
    { route },
  );
}

const link = (i, extra = {}) => ({
  id: String(i),
  short_code: `code${i}`,
  short_url: `https://tinyr.test/code${i}`,
  long_url: `https://example.com/${i}`,
  click_count: i,
  created_at: "2026-12-01T00:00:00Z",
  expires_at: null,
  expired: false,
  ...extra,
});

describe("MyLinks", () => {
  beforeEach(() => vi.resetAllMocks());

  it("says the load failed instead of showing an empty list, and retries", async () => {
    api.getMyLinks.mockRejectedValueOnce({ response: { status: 500, data: {} } });
    api.getMyLinks.mockResolvedValueOnce({ data: { links: [link(1)], total: 1 } });
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't load/i);
    expect(screen.queryByText(/no links yet/i)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(await screen.findByText("https://tinyr.test/code1")).toBeInTheDocument();
  });

  it.each(["/links?q=shop", "/links?q=shop%20&page=2"])("keeps page 2 with whitespace in %s", async (route) => {
    api.getMyLinks.mockResolvedValue({ data: { links: [link(1)], total: 45 } });
    renderPage(route);
    if (!route.includes("page=2")) {
      await userEvent.type(await screen.findByRole("searchbox"), " ");
      await userEvent.click(screen.getByRole("button", { name: /next/i }));
    }
    expect(await screen.findByText(/page 2 of 3/i)).toBeInTheDocument();
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 400)); });
    expect(api.getMyLinks).toHaveBeenLastCalledWith(expect.objectContaining({ q: "shop", page: 2 }));
  });

  it("sends search, sort and page from the URL and shows the pager", async () => {
    api.getMyLinks.mockResolvedValue({ data: { links: [link(1), link(2, { expired: true })], total: 45 } });
    renderPage("/links?q=shop&sort=clicks&page=2");

    expect(await screen.findByText("https://tinyr.test/code2")).toBeInTheDocument();
    expect(api.getMyLinks).toHaveBeenCalledWith({ q: "shop", sort: "clicks", page: 2, page_size: 20, signal: expect.any(AbortSignal) });
    expect(screen.getByText(/page 2 of 3/i)).toBeInTheDocument();
    expect(screen.getByText(/^expired$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/search links/i)).toHaveValue("shop");
  });
});

it("ignores an older search response that arrives last", async () => {
  let resolveOld;
  api.getMyLinks.mockImplementation(({ q }) => q === "new" ? Promise.resolve({ data: { links: [link(2)], total: 1 } }) : new Promise((resolve) => { resolveOld = resolve; }));
  renderPage();
  await userEvent.type(screen.getByLabelText(/search links/i), "new");
  expect(await screen.findByText("https://tinyr.test/code2")).toBeInTheDocument();
  await act(async () => resolveOld({ data: { links: [link(1)], total: 1 } }));
  expect(screen.queryByText("https://tinyr.test/code1")).not.toBeInTheDocument();
  expect(screen.getByText("https://tinyr.test/code2")).toBeInTheDocument();
});


it("reloads search results after editing a link", async () => {
  api.getMyLinks.mockReset();
  api.getMyLinks.mockResolvedValueOnce({ data: { links: [link(1)], total: 1 } }).mockResolvedValueOnce({ data: { links: [], total: 0 } });
  renderPage("/links?q=shop");
  expect(await screen.findByText("https://tinyr.test/code1")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /edit.*code1/i }));
  await userEvent.click(screen.getByRole("button", { name: "Save mock edit" }));
  expect(await screen.findByText(/no links match/i)).toBeInTheDocument();
  expect(api.getMyLinks).toHaveBeenCalledTimes(2);
});

function HistoryButtons() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate("/links?q=new")}>Navigate new</button><button onClick={() => navigate(-1)}>History back</button></>;
}

it("restores the search input when navigating back", async () => {
  api.getMyLinks.mockReset(); api.getMyLinks.mockResolvedValue({ data: { links: [], total: 0 } });
  renderWithApp(<AuthContext.Provider value={{ isLogined: true }}><Toast.Provider><Tooltip.Provider><HistoryButtons /><MyLinks /></Tooltip.Provider></Toast.Provider></AuthContext.Provider>, { route: "/links?q=old" });
  expect(screen.getByLabelText(/search links/i)).toHaveValue("old");
  await userEvent.click(screen.getByRole("button", { name: "Navigate new" }));
  const input = screen.getByLabelText(/search links/i);
  await userEvent.clear(input); await userEvent.type(input, "new");
  expect(input).toHaveValue("new");
  await userEvent.click(screen.getByRole("button", { name: "History back" }));
  await waitFor(() => expect(screen.getByLabelText(/search links/i)).toHaveValue("old"));
  await new Promise((resolve) => setTimeout(resolve, 350));
  expect(screen.getByLabelText(/search links/i)).toHaveValue("old");
});

it("clears the old account's links and ignores its pending response when the account changes", async () => {
  api.getMyLinks.mockReset();
  let finishOld;
  let finishNew;
  api.getMyLinks
    .mockResolvedValueOnce({ data: { links: [link(1)], total: 1 } })
    .mockReturnValueOnce(new Promise((resolve) => { finishOld = resolve; }))
    .mockReturnValueOnce(new Promise((resolve) => { finishNew = resolve; }));
  function SwitchAccount() {
    const [accountId, setAccountId] = useState(1);
    return <AuthContext.Provider value={{ isLogined: true, accountId }}><Toast.Provider><Tooltip.Provider><button onClick={() => setAccountId(2)}>Switch account</button><MyLinks /></Tooltip.Provider></Toast.Provider></AuthContext.Provider>;
  }
  renderWithApp(<SwitchAccount />, { route: "/links" });
  expect(await screen.findByText("https://tinyr.test/code1")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /edit.*code1/i }));
  await userEvent.click(screen.getByRole("button", { name: "Save mock edit" }));
  await waitFor(() => expect(api.getMyLinks).toHaveBeenCalledTimes(2));
  await userEvent.click(screen.getByRole("button", { name: "Switch account" }));
  expect(screen.queryByText("https://tinyr.test/code1")).not.toBeInTheDocument();
  await waitFor(() => expect(api.getMyLinks).toHaveBeenCalledTimes(3));
  expect(api.getMyLinks.mock.calls[1][0].signal.aborted).toBe(true);
  await act(async () => finishNew({ data: { links: [link(2)], total: 1 } }));
  expect(await screen.findByText("https://tinyr.test/code2")).toBeInTheDocument();
  await act(async () => finishOld({ data: { links: [link(1)], total: 1 } }));
  expect(screen.queryByText("https://tinyr.test/code1")).not.toBeInTheDocument();
});

it("marks a link expired while the list stays open", async () => {
  vi.useFakeTimers();
  try {
    api.getMyLinks.mockResolvedValue({ data: { links: [link(1, { expires_at: new Date(Date.now() + 5000).toISOString() })], total: 1 } });
    await act(async () => { renderPage(); });
    expect(screen.getByText("https://tinyr.test/code1")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByText("Expired")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText("Expired")).toBeInTheDocument();
  } finally {
    vi.useRealTimers();
  }
});
