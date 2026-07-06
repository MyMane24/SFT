/**
 * Format numbers in Indian numbering system
 * 900000 → 9 Lakh
 * 5200000 → 52 Lakh
 * 10000000 → 1 Crore
 * 15500000 → 1.55 Crore
 */

const formatDecimal = (value) => {
  // Check if it's a whole number
  if (value % 1 === 0) return value.toFixed(0);
  // Format with 2 decimals and remove trailing zeros
  return parseFloat(value.toFixed(2)).toString();
};

export const formatPriceIndian = (price) => {
  if (!price || price === 0) return "₹0";
  
  // Convert to number if string
  const num = typeof price === "string" ? parseInt(price, 10) : price;
  
  if (num >= 10000000) {
    // Crore
    const crore = num / 10000000;
    const formatted = formatDecimal(crore);
    return `₹${formatted} Crore`;
  }
  
  if (num >= 100000) {
    // Lakh
    const lakh = num / 100000;
    const formatted = formatDecimal(lakh);
    return `₹${formatted} Lakh`;
  }
  
  // Regular format with commas
  return `₹${num.toLocaleString("en-IN")}`;
};

/**
 * Format numbers for display in compact form
 * Used in filter labels and quick displays
 */
export const formatPriceCompact = (price) => {
  if (!price || price === 0) return "₹0";
  
  const num = typeof price === "string" ? parseInt(price, 10) : price;
  
  if (num >= 10000000) {
    const crore = num / 10000000;
    const formatted = formatDecimal(crore);
    return `₹${formatted} Crore`;
  }
  
  if (num >= 100000) {
    const lakh = num / 100000;
    const formatted = formatDecimal(lakh);
    return `₹${formatted} Lakh`;
  }
  
  return `₹${num.toLocaleString("en-IN")}`;
};
