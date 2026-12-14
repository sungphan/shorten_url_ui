import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthContext } from "../../../context/AuthContext.js";
import { renderWithApp } from "../../test/render.jsx";

const firebase = vi.hoisted(() => ({ registerWithEmail: vi.fn() }));
vi.mock("../../lib/firebase.js", () => firebase);

const { default: SignupForm } = await import("./SignupForm.jsx");

describe("SignupForm", () => {
  beforeEach(() => vi.resetAllMocks());

  it("offers ways in when the email already has an account", async () => {
    firebase.registerWithEmail.mockRejectedValue({ code: "auth/email-already-in-use" });
    renderWithApp(
      <AuthContext.Provider value={{ clearAppSession: vi.fn() }}>
        <SignupForm />
      </AuthContext.Provider>,
      { lang: "vi" },
    );

    await userEvent.type(screen.getByLabelText("Họ và tên"), "An Nguyen");
    await userEvent.type(screen.getByLabelText("Email"), "an@gmail.com");
    await userEvent.type(screen.getByLabelText("Mật khẩu"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Đăng ký" }));

    expect(await screen.findByText("an@gmail.com đã có tài khoản.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Đăng nhập bằng email này" })).toHaveAttribute("href", "/auth?mode=signin");
    expect(screen.getByRole("link", { name: /Quên mật khẩu\? Nhận liên kết/ })).toHaveAttribute("href", "/forgot-password");
    expect(screen.getByText(/Tiếp tục với Google ở trên/)).toBeInTheDocument();
  });

  it.each([
    ["account-created-verification-failed", "chưa hoàn tất thiết lập", true],
    ["account-created-signout-failed", "chưa đăng xuất được", false],
  ])("explains how to recover from %s", async (code, message, offerSignin) => {
    firebase.registerWithEmail.mockRejectedValue({ code });
    renderWithApp(<AuthContext.Provider value={{ clearAppSession: vi.fn() }}><SignupForm /></AuthContext.Provider>, { lang: "vi" });
    await userEvent.type(screen.getByLabelText("Họ và tên"), "An Nguyen");
    await userEvent.type(screen.getByLabelText("Email"), "an@gmail.com");
    await userEvent.type(screen.getByLabelText("Mật khẩu"), "password123");
    await userEvent.click(screen.getByRole("button", { name: "Đăng ký" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    const link = screen.queryByRole("link", { name: "Đăng nhập bằng email này" });
    if (offerSignin) expect(link).toHaveAttribute("href", "/auth?mode=signin");
    else expect(link).toBeNull();
  });
});
