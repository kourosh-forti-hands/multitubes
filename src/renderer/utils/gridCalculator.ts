export interface GridLayout {
  columns: number;
  rows: number;
}

export function calculateGrid(videoCount: number): GridLayout {
  if (videoCount <= 0) return { columns: 1, rows: 1 };
  if (videoCount === 1) return { columns: 1, rows: 1 };
  if (videoCount === 2) return { columns: 2, rows: 1 };
  if (videoCount === 3) return { columns: 3, rows: 1 };
  if (videoCount === 4) return { columns: 2, rows: 2 };

  const columns = Math.ceil(Math.sqrt(videoCount));
  const rows = Math.ceil(videoCount / columns);
  return { columns, rows };
}
