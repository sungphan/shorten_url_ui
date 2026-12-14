import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithApp } from "../../test/render.jsx";
import { AuthContext } from "../../../context/AuthContext.js";

const supabase = vi.hoisted(() => ({ getGoogleConfig: vi.fn(), prepareGoogleSignIn: vi.fn(), startGoogleSignIn: vi.fn(), finishGoogleSignIn: vi.fn() }));
vi.mock("../../lib/firebase.js", () => supabase);
const api = vi.hoisted(() => ({ oauthLogin: vi.fn() }));
vi.mock("../../../api/auth.js", () => ({ default: api }));

const { default: GoogleButton } = await import("./GoogleButton.jsx");

describe("GoogleButton", () => {
  beforeEach(() => { vi.resetAllMocks(); supabase.prepareGoogleSignIn.mockResolvedValue({}); });

  it("stays hidden when the backend has Google sign-in off", async () => {
    supabase.getGoogleConfig.mockResolvedValue(null);
    const { container } = renderWithApp(<AuthContext.Provider value={{ authenticate: vi.fn() }}><GoogleButton /></AuthContext.Provider>);
    await waitFor(() => expect(supabase.getGoogleConfig).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("lets the user retry after a configuration request fails", async () => {
    supabase.getGoogleConfig.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce({ projectId: "test" });
    renderWithApp(<AuthContext.Provider value={{ authenticate: vi.fn() }}><GoogleButton /></AuthContext.Provider>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load Google sign-in");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: /continue with google/i })).toBeEnabled();
  });

  it("lets the user retry after Firebase initialization fails", async () => {
    supabase.getGoogleConfig.mockResolvedValue({ projectId: "test" });
    supabase.prepareGoogleSignIn.mockRejectedValueOnce(new Error("network")).mockResolvedValueOnce({});
    renderWithApp(<AuthContext.Provider value={{ authenticate: vi.fn() }}><GoogleButton /></AuthContext.Provider>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load Google sign-in");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    const button = await screen.findByRole("button", { name: /continue with google/i });
    await waitFor(() => expect(button).toBeEnabled());
    expect(supabase.prepareGoogleSignIn).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("starts the Google flow and reports a failure", async () => {
    supabase.getGoogleConfig.mockResolvedValue({ supabase_url: "https://x.supabase.co", publishable_key: "pk" });
    supabase.startGoogleSignIn.mockRejectedValue(new Error("boom"));
    renderWithApp(<AuthContext.Provider value={{ authenticate: vi.fn() }}><GoogleButton /></AuthContext.Provider>, { lang: "vi" });

    await userEvent.click(await screen.findByRole("button", { name: "Tiếp tục với Google" }));
    expect(supabase.startGoogleSignIn).toHaveBeenCalledOnce();
    expect(await screen.findByRole("alert")).toHaveTextContent("Không đăng nhập được bằng Google");
  });
});


it("exchanges the Firebase token for the app session", async () => {
  supabase.prepareGoogleSignIn.mockResolvedValue({});
  supabase.getGoogleConfig.mockResolvedValue({ projectId: "test" });
  supabase.startGoogleSignIn.mockResolvedValue({ token: "firebase-token", credential: "credential" });
  api.oauthLogin.mockResolvedValue({ data: { token: "app-token", user: { email: "a@example.com" } } });
  const authenticate = vi.fn();
  renderWithApp(<AuthContext.Provider value={{ authenticate }}><GoogleButton /></AuthContext.Provider>);
  await userEvent.click(await screen.findByRole("button", { name: /continue with google/i }));
  await waitFor(() => expect(authenticate).toHaveBeenCalledWith("app-token", { email: "a@example.com" }));
  expect(api.oauthLogin).toHaveBeenCalledWith("firebase-token");
});

it("waits for Firebase to be ready before allowing a popup", async () => {
  let ready;
  supabase.getGoogleConfig.mockResolvedValue({ projectId: "test" });
  supabase.prepareGoogleSignIn.mockReturnValue(new Promise((resolve) => { ready = resolve; }));
  renderWithApp(<AuthContext.Provider value={{ authenticate: vi.fn() }}><GoogleButton /></AuthContext.Provider>);
  const button = await screen.findByRole("button", { name: /continue with google/i });
  expect(button).toBeDisabled();
  ready({});
  await waitFor(() => expect(button).toBeEnabled());
});

it("explains when Google email needs separate verification", async () => {
  supabase.getGoogleConfig.mockResolvedValue({ projectId: "test" });
  supabase.prepareGoogleSignIn.mockResolvedValue({});
  supabase.startGoogleSignIn.mockResolvedValue({ token: "firebase-token", credential: "credential" });
  api.oauthLogin.mockRejectedValue({ response: { data: { error: "google email requires separate verification" } } });
  renderWithApp(<AuthContext.Provider value={{ authenticate: vi.fn() }}><GoogleButton /></AuthContext.Provider>, { lang: "vi" });
  const button = await screen.findByRole("button", { name: "Tiếp tục với Google" });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent("địa chỉ Gmail");
});

it("opens the popup before requesting the session lock and ignores a result after logout", async () => {
  vi.resetAllMocks();
  supabase.getGoogleConfig.mockResolvedValue({ projectId: "test" });
  supabase.prepareGoogleSignIn.mockResolvedValue({});
  let finishPopup;
  supabase.startGoogleSignIn.mockReturnValue(new Promise((resolve) => { finishPopup = resolve; }));
  const authenticate = vi.fn();
  renderWithApp(<AuthContext.Provider value={{ authenticate }}><GoogleButton /></AuthContext.Provider>);
  const button = await screen.findByRole("button", { name: /continue with google/i });
  await waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
  expect(supabase.startGoogleSignIn).toHaveBeenCalledOnce();
  localStorage.setItem("auth_generation", "logged-out");
  finishPopup({ token: "firebase-token", credential: "credential" });
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(api.oauthLogin).not.toHaveBeenCalled();
  expect(authenticate).not.toHaveBeenCalled();
});
