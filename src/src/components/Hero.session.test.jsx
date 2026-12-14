import { useState } from "react";
import { expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthContext } from "../../context/AuthContext.js";
import { renderWithApp } from "../test/render.jsx";
import Toaster from "./Toaster.jsx";

const request = vi.hoisted(() => vi.fn());
vi.mock("../../api/url", () => ({ default: { getShortcode: request } }));
vi.mock("./Navbar", () => ({ default: () => null }));
const { default: Home } = await import("../pages/Home.jsx");
const { default: Hero } = await import("./Hero.jsx");

it("lets an expired user explicitly clear the session and retry as a guest", async () => {
 const logout = vi.fn().mockResolvedValue();
 request.mockRejectedValueOnce({ code: "ERR_SESSION_EXPIRED" });
 renderWithApp(<Toaster><AuthContext.Provider value={{ isLogined: false, logout }}><Hero /></AuthContext.Provider></Toaster>);
 await userEvent.type(screen.getByLabelText("URL"), "https://example.com");
 await userEvent.click(screen.getByRole("button", { name: /get short link/i }));
 const button = await screen.findByRole("button", { name: /continue as guest/i });
 await userEvent.click(button);
 expect(logout).toHaveBeenCalledOnce();
 request.mockResolvedValueOnce({ data: { url: "https://short.example/abc" } });
 await userEvent.click(screen.getByRole("button", { name: /get short link/i }));
 expect(request).toHaveBeenCalledTimes(2);
});

it("keeps the guest action available when Firebase logout fails", async () => {
 const logout = vi.fn().mockRejectedValue(new Error("offline"));
 request.mockReset();
 request.mockRejectedValueOnce({ code: "ERR_SESSION_EXPIRED" });
 renderWithApp(<Toaster><AuthContext.Provider value={{ isLogined: false, logout }}><Hero /></AuthContext.Provider></Toaster>);
 await userEvent.type(screen.getByLabelText("URL"), "https://example.com");
 await userEvent.click(screen.getByRole("button", { name: /get short link/i }));
 await userEvent.click(await screen.findByRole("button", { name: /continue as guest/i }));
 expect(await screen.findByRole("alert")).toHaveTextContent("Could not sign out");
 expect(screen.getByRole("button", { name: /continue as guest/i })).toBeEnabled();
});

it("hides the guest action when a new session becomes active", async () => {
 const logout = vi.fn().mockResolvedValue();
 request.mockReset();
 request.mockRejectedValueOnce({ code: "ERR_SESSION_EXPIRED" });
 function Wrapper() {
   const [signedIn, setSignedIn] = useState(false);
   return <Toaster><AuthContext.Provider value={{ isLogined: signedIn, logout }}><button onClick={() => setSignedIn(true)}>New session</button><Hero /></AuthContext.Provider></Toaster>;
 }
 renderWithApp(<Wrapper />);
 await userEvent.type(screen.getByLabelText("URL"), "https://example.com");
 await userEvent.click(screen.getByRole("button", { name: /get short link/i }));
 expect(await screen.findByRole("button", { name: /continue as guest/i })).toBeInTheDocument();
 await userEvent.click(screen.getByRole("button", { name: "New session" }));
 expect(screen.queryByRole("button", { name: /continue as guest/i })).not.toBeInTheDocument();
 expect(screen.queryByRole("alert")).not.toBeInTheDocument();
 const input = screen.getByLabelText("URL");
 await userEvent.clear(input);
 await userEvent.type(input, "not a url");
 await userEvent.click(screen.getByRole("button", { name: /get short link/i }));
 expect(await screen.findByRole("alert")).toBeInTheDocument();
 expect(logout).not.toHaveBeenCalled();
});

it("does not sign out if the session changed before clicking guest", async () => {
 const logout = vi.fn().mockResolvedValue(true);
 localStorage.setItem("jwt_token", "old-token");
 request.mockReset(); request.mockRejectedValueOnce({ code: "ERR_SESSION_EXPIRED" });
 renderWithApp(<Toaster><AuthContext.Provider value={{ isLogined: false, logout }}><Hero /></AuthContext.Provider></Toaster>);
 await userEvent.type(screen.getByLabelText("URL"), "https://example.com");
 await userEvent.click(screen.getByRole("button", { name: /get short link/i }));
 const button = await screen.findByRole("button", { name: /continue as guest/i });
 localStorage.setItem("jwt_token", "new-token");
 await userEvent.click(button);
 expect(logout).not.toHaveBeenCalled();
 expect(localStorage.getItem("jwt_token")).toBe("new-token");
});

it.each([true, false])("clears account data when switching users (pending: %s)", async (pending) => {
 let finish;
 request.mockReset().mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
 function Switcher() {
   const [accountId, setAccountId] = useState(1);
   return <Toaster><AuthContext.Provider value={{ isLogined: true, accountId }}>
     <button onClick={() => setAccountId(2)}>Switch account</button>
     <Home />
   </AuthContext.Provider></Toaster>;
 }
 renderWithApp(<Switcher />);
 await userEvent.type(screen.getByLabelText("URL"), "https://example.com/private");
 await userEvent.click(screen.getByRole("button", { name: /get short link/i }));
 expect(request).toHaveBeenCalledOnce();
 const complete = () => act(async () => finish({ data: { url: "https://short.example/abc" } }));
 if (!pending) {
   await complete();
   expect(screen.getByText("https://short.example/abc")).toBeInTheDocument();
 }
 await userEvent.click(screen.getByRole("button", { name: "Switch account" }));
 if (pending) await complete();
 expect(screen.getByLabelText("URL")).toHaveValue("");
 expect(screen.queryByText("https://short.example/abc")).not.toBeInTheDocument();
});
