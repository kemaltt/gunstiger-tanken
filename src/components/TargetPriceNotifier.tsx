"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { getReachedTargets } from "@/actions/favorites";
import { formatPrice } from "@/lib/format";
import { FUELS } from "@/lib/search";

const CHECK_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Checks target prices when the site is opened. TankerKoenig only allows requests
 * triggered by users, so there is deliberately no polling.
 */
export function TargetPriceNotifier() {
  const { data: session } = useSession();
  const t = useTranslations('TargetPrice');
  const locale = useLocale();
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;
    const key = `target-check:${userId}`;
    if (Date.now() - Number(sessionStorage.getItem(key)) < CHECK_INTERVAL_MS) return;
    sessionStorage.setItem(key, String(Date.now()));

    getReachedTargets()
      .then((targets) => {
        for (const target of targets) {
          toast.success(t('reached'), {
            description: `${target.name}: ${FUELS[target.fuel]} ${formatPrice(target.price, locale)} €`,
            duration: 10_000,
          });
        }
      })
      .catch(() => {});
  }, [userId, t, locale]);

  return null;
}
