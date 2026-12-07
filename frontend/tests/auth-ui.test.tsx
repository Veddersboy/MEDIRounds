import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import AuthForm from "../components/auth-form";
import { Shell } from "../components/shell";

const mocks = vi.hoisted(() => ({
  signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn(),
  push: vi.fn(), refresh: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
  usePathname: () => "/",
}));
vi.mock("@/src/lib/auth-client", () => ({
  authClient: { signIn: { email: mocks.signIn }, signUp: { email: mocks.signUp }, signOut: mocks.signOut },
}));
vi.mock("@/lib/repository", () => ({ repository: {} }));
vi.mock("../components/app-provider", () => ({
  useApp: () => ({
    sessions: [], settings: { specialty: "Endocrinology" },
    refresh: vi.fn(), error: "", user: { name: "Dr. Test" },
  }),
}));

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
});

function fillCredentials() {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "doctor@example.com" } });
  fireEvent.change(screen.getByLabelText("Password", { exact: true }), { target: { value: "password123" } });
}

describe("User Auth frontend", () => {
  it("signs in and redirects on success", async () => {
    mocks.signIn.mockResolvedValue({ error: null });
    render(<AuthForm mode="sign-in" />);
    fillCredentials();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/"));
    expect(mocks.signIn).toHaveBeenCalledWith({ email: "doctor@example.com", password: "password123" });
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  it("creates an account and redirects on success", async () => {
    mocks.signUp.mockResolvedValue({ error: null });
    render(<AuthForm mode="sign-up" />);
    fillCredentials();
    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Dr. Test" } });
    fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: "password123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/"));
    expect(mocks.signUp).toHaveBeenCalledWith({
      name: "Dr. Test", email: "doctor@example.com", password: "password123",
    });
  });

  it("shows the authentication error without redirecting", async () => {
    mocks.signIn.mockResolvedValue({ error: { message: "Invalid credentials" } });
    render(<AuthForm mode="sign-in" />);
    fillCredentials();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Invalid credentials");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("handles a rejected auth request", async () => {
    mocks.signIn.mockRejectedValue(new Error("offline"));
    render(<AuthForm mode="sign-in" />);
    fillCredentials();
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Please check your connection");
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("signs out and redirects to sign-in", async () => {
    mocks.signOut.mockResolvedValue({ error: null });
    render(<Shell><div>Workspace</div></Shell>);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/sign-in"));
    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(mocks.refresh).toHaveBeenCalledOnce();
  });

  it("does not redirect when sign-out fails", async () => {
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    mocks.signOut.mockResolvedValue({ error: { message: "Could not sign out" } });
    render(<Shell><div>Workspace</div></Shell>);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(alert).toHaveBeenCalledWith("Could not sign out"));
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
