import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../../test/render.jsx";
const api = vi.hoisted(() => ({ updateLink: vi.fn() }));
vi.mock("../../../api/url", () => ({ default: api }));
vi.mock("../Modal.jsx", () => ({ default: ({ children }) => <div>{children}</div> }));
import EditLinkDialog from "./EditLinkDialog.jsx";

it("edits an expired link without changing its expiry", async () => {
 const link = { id: "7", short_code: "abc", short_url: "https://tinyr.test/abc", long_url: "https://old.test/", expires_at: "2020-01-01T00:00:00Z" };
 api.updateLink.mockResolvedValue({ data: { link } });
 renderWithApp(<EditLinkDialog link={link} open onOpenChange={() => {}} onSaved={() => {}} />);
 const dest = screen.getByLabelText(/destination/i);
 await userEvent.clear(dest); await userEvent.type(dest, "https://new.test/");
 await userEvent.click(screen.getByRole("button", { name: /^save$/i }));
 expect(api.updateLink).toHaveBeenCalledWith(link, { url: "https://new.test/" });
});
