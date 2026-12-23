import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import ar from "../../locales/ar/translation.json";
import { validate } from "@/features/auth/useAuthForm";
import { createI18n } from "@/i18n/create";
import type { Translation } from "@/i18n/types";
import { ConfirmDialog } from "@/widgets/ConfirmDialog";
import { Tabs } from "@/widgets/Tabs";

const wrap = (node: React.ReactNode) =>
  render(<I18nextProvider i18n={createI18n("ar", ar as Translation)}>{node}</I18nextProvider>);

describe("auth validation", () => {
  it("requires a name and a long password only on signup", () => {
    const values = { name: "", email: "a@b.co", password: "123" };
    expect(validate("login", values)).toEqual({});
    expect(validate("signup", values)).toEqual({ name: "required", password: "password" });
  });

  it("rejects a malformed email", () => {
    expect(validate("login", { name: "", email: "abc", password: "x" })).toEqual({ email: "email" });
  });
});

describe("overlays and tabs", () => {
  it("confirms and cancels", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    wrap(<ConfirmDialog open title="t" message="m" onConfirm={onConfirm} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "تأكيد" }));
    await userEvent.click(screen.getByRole("button", { name: "إلغاء" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("moves to the next tab with the left arrow in RTL", async () => {
    wrap(<Tabs label="l" items={[{ key: "a", title: "A", content: "1" }, { key: "b", title: "B", content: "2" }]} />);
    await userEvent.click(screen.getByRole("tab", { name: "A" }));
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "B" })).toHaveAttribute("aria-selected", "true");
  });
});
