/** One page in `data`; `totalCount` is the full result size for the current filter. */
export type PagedResponse<T> = {
  data: T[]
  totalCount: number
}
