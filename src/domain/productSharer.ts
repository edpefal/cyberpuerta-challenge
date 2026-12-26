export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

export interface ProductSharer {
  /** `path` is the in-app route of the product; the adapter turns it into a link. */
  share(content: { title: string; path: string }): Promise<ShareOutcome>;
}
