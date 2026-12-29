import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it, vi } from "vitest";
import ar from "../../locales/ar/translation.json";
import { AdminLayout } from "@/features/admin/AdminLayout";
import { AdminTable } from "@/features/admin/ui";
import { createI18n } from "@/i18n/create";
import type { Translation } from "@/i18n/types";
import { ApiError } from "@/lib/api";

const wrap = (node: React.ReactNode) =>
  render(<I18nextProvider i18n={createI18n("ar", ar as Translation)}>{node}</I18nextProvider>);

describe("admin ui", () => {
  it("renders rows and moves to the next server page", async () => {
    const onPage = vi.fn();
    wrap(
      <AdminTable
        caption="c"
        columns={[{ key: "name", header: "الاسم", render: (row: { id: string; name: string }) => row.name }]}
        rows={[{ id: "1", name: "متجر نايل" }]}
        rowKey={(row) => row.id}
        meta={{ page: 1, limit: 20, total: 21, totalPages: 2 }}
        onPage={onPage}
      />,
    );

    expect(screen.getByText("متجر نايل")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(onPage).toHaveBeenCalledWith(2);
    expect(screen.getByText("صفحة 1 من 2")).toBeInTheDocument();
  });

  it("renders the page heading and content", () => {
    wrap(
      <AdminLayout title="العنوان" description="الوصف">
        <p>المحتوى</p>
      </AdminLayout>,
    );

    expect(screen.getByRole("heading", { name: "العنوان" })).toBeInTheDocument();
    expect(screen.getByText("الوصف")).toBeInTheDocument();
    expect(screen.getByText("المحتوى")).toBeInTheDocument();
  });

  it("keeps a way back when a later page becomes empty", async () => {
    const onPage = vi.fn();
    wrap(
      <AdminTable
        caption="c"
        columns={[{ key: "name", header: "الاسم", render: () => null }]}
        rows={[]}
        rowKey={() => "x"}
        meta={{ page: 2, limit: 20, total: 20, totalPages: 1 }}
        onPage={onPage}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "السابق" }));
    expect(onPage).toHaveBeenCalledWith(1);
  });

  it("shows the server error reason", () => {
    wrap(
      <AdminTable
        caption="c"
        columns={[]}
        rows={[]}
        rowKey={() => "x"}
        failure={new ApiError("FORBIDDEN")}
      />,
    );
    expect(screen.getByText(ar.errors.FORBIDDEN)).toBeInTheDocument();
  });

  it("shows the empty state instead of an empty table", () => {
    wrap(
      <AdminTable
        caption="c"
        columns={[{ key: "name", header: "الاسم", render: () => null }]}
        rows={[]}
        rowKey={() => "x"}
      />,
    );
    expect(screen.getByText("لا توجد بيانات")).toBeInTheDocument();
  });
});
