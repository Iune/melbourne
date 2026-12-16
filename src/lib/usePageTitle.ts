import { useEffect } from 'react';

/**
 * Sets the browser tab title to "Melbourne - <page>" while the calling page is shown.
 *
 * @param page The name of the current page or wizard step, such as `Design`.
 */
export function usePageTitle(page: string): void {
  useEffect(() => {
    document.title = `Melbourne - ${page}`;
  }, [page]);
}
