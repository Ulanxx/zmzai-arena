// Arena 与 Data 共用的 HTTP 行情类型。价格按报价货币计，成交量按股或币计。
/** 日线 K 线（升序：早 → 晚） */
export interface Bar {
  /** 交易日 / 自然日，yyyy-mm-dd（加密为 UTC 自然日） */
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type BarRange = "1m" | "3m" | "6m" | "1y";
