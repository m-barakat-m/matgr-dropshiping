import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import ar from "../../locales/ar/translation.json";
import { Customers } from "@/features/customers/Customers";
import { customers } from "@/features/customers/sample";
import { createI18n } from "@/i18n/create";
import type { Translation } from "@/i18n/types";
import { PreferencesProvider } from "@/widgets/preferences-context";
import { ToastProvider } from "@/widgets/Toast";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: React.ComponentProps<"a">) => <a href={href} {...rest}>{children}</a>,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dashboard/customers",
}));

// وضع المعاينة دون خادم: بيانات العينة وصلاحيات مفتوحة
function renderPage() {
  render(
    <I18nextProvider i18n={createI18n("ar", ar as Translation)}>
      <PreferencesProvider languages={[{ code: "ar", name: "العربية" }, { code: "en", name: "English" }]} initialMode="light">
        <ToastProvider>
          <Customers />
        </ToastProvider>
      </PreferencesProvider>
    </I18nextProvider>,
  );
}

const firstCell = () => screen.getAllByRole("cell")[0];

describe("customers page", () => {
  it("shows the sample badge and one row per customer", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "العملاء" })).toBeInTheDocument();
    expect(screen.getByText("بيانات تجريبية")).toBeInTheDocument();
    expect(screen.getByText(`${customers.length} نتائج`)).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(customers.length + 1);
    expect(screen.getByText("Ahmed Ali")).toBeInTheDocument();
    expect(screen.getByText("01000000001")).toBeInTheDocument();
  });

  it("searches by name and shows the empty state", async () => {
    renderPage();
    await userEvent.type(screen.getByRole("searchbox"), "Mona");
    expect(screen.getByText("نتيجة واحدة")).toBeInTheDocument();
    expect(screen.queryByText("Ahmed Ali")).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox"), "xx");
    expect(screen.getByText("لا توجد بيانات")).toBeInTheDocument();
  });

  it("sorts by orders count in both directions", async () => {
    renderPage();
    const header = screen.getByRole("button", { name: /عدد الطلبات/ });
    await userEvent.click(header);
    expect(firstCell()).toHaveTextContent("Youssef Adel");
    await userEvent.click(header);
    expect(firstCell()).toHaveTextContent("Ahmed Ali");
  });
});
