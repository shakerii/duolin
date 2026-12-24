export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export type CursorPageInput = {
  cursor?: string;
  take?: number;
};

export type CursorPageArgs = {
  take: number;
  skip?: number;
  cursor?: { id: string };
};

export function normalizePageSize(take?: number): number {
  if (take === undefined) {
    return DEFAULT_PAGE_SIZE;
  }

  if (!Number.isFinite(take) || take < 1) {
    return DEFAULT_PAGE_SIZE;
  }

  return Math.min(Math.floor(take), MAX_PAGE_SIZE);
}

export function cursorPageArgs(input: CursorPageInput = {}): CursorPageArgs {
  const take = normalizePageSize(input.take);

  if (!input.cursor) {
    return { take };
  }

  return {
    take,
    skip: 1,
    cursor: { id: input.cursor },
  };
}
