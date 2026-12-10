// @bizcity-layer domain
/**
 * Tính giá bán từ giá vốn. Làm tròn tới đồng.
 * @bizcity-role DOM FIN
 */
export function tinhGia(giaVon: number, heSo = 1.2): number { return Math.round(giaVon * heSo); }
/** Giá đã tính. */
export interface Gia { value: number }
/** @bizcity-role XYZ */
export const noiBo = (x: number) => x + 1;
