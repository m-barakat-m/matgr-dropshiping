import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nextProvider } from "react-i18next";
import { describe, expect, it } from "vitest";
import ar from "../../locales/ar/translation.json";
import { createI18n } from "@/i18n/create";
import type { Translation } from "@/i18n/types";
import { DataTable } from "@/widgets/DataTable";
import { FormField } from "@/widgets/FormField";

const rows = [{ name: "ب", stock: 10 }, { name: "أ", stock: 2 }, { name: "ت", stock: 5 }];

function renderTable(pageSize = 10) {
  render(
    <I18nextProvider i18n={createI18n("ar", ar as Translation)}>
      <DataTable
        caption="c"
        rows={rows}
        rowKey={(row) => row.name}
        pageSize={pageSize}
        columns={[
          { key: "name", header: "الاسم", value: (row) => row.name },
          { key: "stock", header: "المخزون", value: (row) => row.stock },
        ]}
      />
    </I18nextProvider>,
  );
}

const firstCell = () => screen.getAllByRole("cell")[0];

describe("DataTable", () => {
  it("sorts numbers numerically and reverses on second click", async () => {
    renderTable();
    const header = screen.getByRole("button", { name: /المخزون/ });
    await userEvent.click(header);
    expect(firstCell()).toHaveTextContent("أ");
    await userEvent.click(header);
    expect(firstCell()).toHaveTextContent("ب");
  });

  it("filters, uses Arabic plural forms and shows the empty state", async () => {
    renderTable();
    expect(screen.getByText("3 نتائج")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox"), "ت");
    expect(screen.getByText("نتيجة واحدة")).toBeInTheDocument();
    await userEvent.type(screen.getByRole("searchbox"), "xx");
    expect(screen.getByText("لا توجد بيانات")).toBeInTheDocument();
  });

  it("paginates", async () => {
    renderTable(2);
    await userEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByText("صفحة 2 من 2")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });
});

describe("FormField", () => {
  it("links the error to the control", () => {
    render(<FormField label="اسم" error="مطلوب" />);
    const input = screen.getByLabelText("اسم");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("مطلوب");
  });
});
