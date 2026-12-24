import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/routing";
import { parseSearch, searchHref } from "@/lib/search";

/** Old address of the results, kept for existing links. */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  redirect({ href: searchHref(parseSearch(await searchParams)), locale: await getLocale() });
}
