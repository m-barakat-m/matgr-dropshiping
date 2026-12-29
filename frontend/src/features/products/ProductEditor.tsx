"use client";

import { useTranslation } from "react-i18next";
import { DashboardLayout, useStoreId } from "@/features/dashboard/DashboardLayout";
import { store } from "@/features/dashboard/sample";
import { useResource } from "@/lib/useResource";
import type { Language } from "@/widgets/Preferences";
import { ErrorState, LoadingState } from "@/widgets/StateViews";
import { getProduct } from "./api";
import { ProductFields } from "./ProductForm";

interface Props {
  productId: string;
  languages: Language[];
  defaultLanguage: string;
}

const load = (key: string) => {
  const [storeId = "", productId = ""] = key.split("|");
  return getProduct(storeId, productId);
};

function Editor({ productId, ...props }: Props) {
  const { t } = useTranslation();
  const storeId = useStoreId();
  const { data, failure, reload } = useResource(storeId && `${storeId}|${productId}`, load, null);
  if (failure) return <ErrorState onRetry={reload} />;
  if (data) return <ProductFields key={data.id} product={data} {...props} />;
  // دون خادم لا يوجد منتج يُعدل
  if (storeId) return <LoadingState />;
  return (
    <div className="flex flex-col gap-2 p-4 pt-0">
      <h1 className="text-2xl font-bold">{t("products.editTitle")}</h1>
      <p className="text-muted">{t("common.notConnected")}</p>
    </div>
  );
}

export function ProductEditor(props: Props) {
  return (
    <DashboardLayout storeName={store.name} requires="products:update">
      <Editor {...props} />
    </DashboardLayout>
  );
}
