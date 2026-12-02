import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Login from "@/pages/Login";

const authMocks = vi.hoisted(() => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
  resetPassword: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => authMocks,
}));

vi.mock("@/contexts/LanguageContext", () => ({
  useLanguage: () => ({ t: (key: string) => key, language: "en" }),
}));

vi.mock("@/components/NavHeader", () => ({
  NavHeader: () => null,
}));

function renderLogin(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<Login />} />
      </Routes>
    </MemoryRouter>
  );
}

describe("role-specific login portals", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMocks.signIn.mockResolvedValue({ error: "Wrong account role" });
    authMocks.signUp.mockResolvedValue({ error: "Therapist registration is invitation-only" });
  });

  it("locks therapist login to therapist accounts", async () => {
    renderLogin("/login?role=therapist");

    expect(screen.getByText("Therapist portal — therapist accounts only.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "auth.patient" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("auth.email"), {
      target: { value: "patient@example.test" },
    });
    fireEvent.change(screen.getByLabelText("auth.password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "auth.login" }));

    await waitFor(() => {
      expect(authMocks.signIn).toHaveBeenCalledWith(
        "patient@example.test",
        "password123",
        "therapist"
      );
    });
  });

  it("keeps the patient portal free of therapist role controls", () => {
    renderLogin("/login?role=patient");

    expect(screen.queryByText("Patient portal — patient accounts only.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "auth.therapist" })).not.toBeInTheDocument();
  });

  it("defaults the general login page to patients without a role selector", () => {
    renderLogin("/login");

    expect(screen.queryByRole("button", { name: "auth.therapist" })).not.toBeInTheDocument();
  });

  it("locks therapist signup to the therapist role", async () => {
    renderLogin("/login?role=therapist");
    fireEvent.click(screen.getByRole("button", { name: "auth.signup" }));

    expect(screen.queryByRole("button", { name: "auth.patient" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("auth.name"), {
      target: { value: "Portal Test" },
    });
    fireEvent.change(screen.getByLabelText("auth.email"), {
      target: { value: "therapist@example.test" },
    });
    fireEvent.change(screen.getByLabelText("auth.password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "auth.signup" }));

    await waitFor(() => {
      expect(authMocks.signUp).toHaveBeenCalledWith({
        email: "therapist@example.test",
        password: "password123",
        name: "Portal Test",
        role: "therapist",
      });
    });
  });
});
