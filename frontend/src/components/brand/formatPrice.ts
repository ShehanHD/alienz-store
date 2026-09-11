/** Prices are euros with two decimals, e.g. €49.00 (the format the storefront has always used). */
export function formatPrice(price: number): string {
  return `€${price.toFixed(2)}`
}
