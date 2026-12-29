import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { afterEach, describe, expect, it, vi } from "vitest";
import ar from "../../locales/ar/translation.json";
import { Gateways } from "@/features/gateways/Gateways";
import { sampleGateways } from "@/features/gateways/sample";
import { createI18n } from "@/i18n/create";
import type { Translation } from "@/i18n/types";
import { PreferencesProvider } from "@/widgets/preferences-context";
import { ToastProvider } from "@/widgets/Toast";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: React.ComponentProps<"a">) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/gateways",
}));

const writeText = vi.fn();

function renderPage() {
  // jsdom لا يوفر clipboard، فنضيفه فوق navigator الأصلي دون استبداله
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  render(
    <I18nextProvider i18n={createI18n("ar", ar as Translation)}>
      <PreferencesProvider languages={[{ code: "ar", name: "العربية" }, { code: "en", name: "English" }]} initialMode="light">
        <ToastProvider>
          <Gateways />
        </ToastProvider>
      </PreferencesProvider>
    </I18nextProvider>,
  );
}

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  writeText.mockReset();
});

describe("gateway webhook link", () => {
  it("shows the webhook url of a connected gateway and copies it", async () => {
    writeText.mockResolvedValue(undefined);
    renderPage();
    const url = sampleGateways[0]!.webhookUrl;
    expect(screen.getByLabelText("رابط Webhook")).toHaveValue(url);
    await userEvent.click(screen.getByRole("button", { name: "نسخ رابط Webhook الخاص بـ Paymob" }));
    expect(writeText).toHaveBeenCalledWith(url);
    expect(await screen.findByText("نُسخ رابط Webhook")).toBeInTheDocument();
  });

  it("reports a clear failure when copying is unavailable", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "نسخ رابط Webhook الخاص بـ Paymob" }));
    expect(await screen.findByText("تعذر النسخ. انسخ الرابط يدويا")).toBeInTheDocument();
  });
});
