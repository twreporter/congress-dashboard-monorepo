import type { TabProps } from '@/components/sidebar/type'

/**
 * The tabs a list opens with: the first `maxTabs` items. A preferred item
 * outside them is put first, pushing out the last tab, so it is still shown.
 */
export const pickInitialTabs = (
  items: TabProps[],
  maxTabs: number,
  preferredSlug?: string | null
): TabProps[] => {
  const tabs = items.slice(0, maxTabs)
  if (!preferredSlug || tabs.some(({ slug }) => slug === preferredSlug)) {
    return tabs
  }
  const preferred = items.find(({ slug }) => slug === preferredSlug)
  return preferred ? [preferred, ...tabs.slice(0, maxTabs - 1)] : tabs
}

/** Index of the preferred tab, or the first tab when it is not shown. */
export const indexOfSlug = (tabs: TabProps[], slug?: string | null) =>
  Math.max(
    0,
    tabs.findIndex((tab) => tab.slug === slug)
  )
