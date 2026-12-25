import { useState } from "react";
import { useTranslation } from "react-i18next";
import { errorKey } from "@/features/auth/errors";
import { useToast } from "@/widgets/Toast";

/** ينفذ تعديلاً على الخادم ويبلغ بالنتيجة. دون متجر تبقى الشاشة معاينة */
export function useAction(storeId: string | undefined, reload: () => void) {
  const { t } = useTranslation();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function run(action: (storeId: string) => Promise<unknown>, done: () => void = () => {}) {
    if (!storeId) {
      done();
      return toast(t("common.notConnected"), "danger");
    }
    setBusy(true);
    try {
      await action(storeId);
      toast(t("common.saved"), "success");
      reload();
    } catch (error) {
      toast(t(errorKey(error)), "danger");
    } finally {
      // النافذة تغطي الرسالة فتُغلق
      done();
      setBusy(false);
    }
  }

  return { busy, run };
}
