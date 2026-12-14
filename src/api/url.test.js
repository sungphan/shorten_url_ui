import { expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }));
vi.mock("./axios", () => ({ default: mock }));
import url from "./url";

it("returns absolute short URLs for creation, listing, edits and stats", async () => {
  mock.post.mockResolvedValue({ data: { url: "example.com/a", link: { short_url: "example.com/a" } } });
  mock.get.mockResolvedValueOnce({ data: { links: [{ short_url: "example.com/a" }] } }).mockResolvedValueOnce({ data: { link: { short_url: "example.com/a" } } });
  mock.patch.mockResolvedValue({ data: { link: { short_url: "example.com/a" } } });
  const expected = `${window.location.protocol}//example.com/a`;
  expect((await url.getShortcode("https://example.org")).data.url).toBe(expected);
  expect((await url.getMyLinks()).data.links[0].short_url).toBe(expected);
  const link = { id: "9007199254740993", short_code: "a" };
  expect((await url.updateLink(link, {})).data.link.short_url).toBe(expected);
  expect(mock.patch).toHaveBeenCalledWith("/links/a", {}, { params: { id: link.id } });
  await url.deleteLink(link);
  expect(mock.delete).toHaveBeenCalledWith("/links/a", { params: { id: link.id } });
  expect((await url.getStats(link)).data.link.short_url).toBe(expected);
  expect(mock.get).toHaveBeenCalledWith("/links/a/stats", { params: { days: 30, id: link.id } });
});
