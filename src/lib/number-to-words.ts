const ones = [
  "",
  "ONE",
  "TWO",
  "THREE",
  "FOUR",
  "FIVE",
  "SIX",
  "SEVEN",
  "EIGHT",
  "NINE",
  "TEN",
  "ELEVEN",
  "TWELVE",
  "THIRTEEN",
  "FOURTEEN",
  "FIFTEEN",
  "SIXTEEN",
  "SEVENTEEN",
  "EIGHTEEN",
  "NINETEEN",
];

const tens = [
  "",
  "",
  "TWENTY",
  "THIRTY",
  "FORTY",
  "FIFTY",
  "SIXTY",
  "SEVENTY",
  "EIGHTY",
  "NINETY",
];

function convertLessThanThousand(num: number): string {
  if (num === 0) return "";
  let result = "";
  if (num >= 100) {
    result += ones[Math.floor(num / 100)] + " HUNDRED ";
    num %= 100;
  }
  if (num > 0) {
    if (num < 20) {
      result += ones[num];
    } else {
      result += tens[Math.floor(num / 10)];
      if (num % 10 > 0) {
        result += " " + ones[num % 10];
      }
    }
  }
  return result.trim();
}

export function numberToWords(amount: number, currency = "AED"): string {
  if (isNaN(amount) || amount === 0) {
    return `ZERO ${currency} ONLY`;
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);
  const integerPart = Math.floor(absAmount);
  const decimalPart = Math.round((absAmount - integerPart) * 100);

  if (integerPart === 0 && decimalPart === 0) {
    return `ZERO ${currency} ONLY`;
  }

  let words = "";

  const billions = Math.floor(integerPart / 1_000_000_000);
  const millions = Math.floor((integerPart % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((integerPart % 1_000_000) / 1000);
  const remainder = integerPart % 1000;

  if (billions > 0) {
    words += convertLessThanThousand(billions) + " BILLION ";
  }
  if (millions > 0) {
    words += convertLessThanThousand(millions) + " MILLION ";
  }
  if (thousands > 0) {
    words += convertLessThanThousand(thousands) + " THOUSAND ";
  }
  if (remainder > 0) {
    words += convertLessThanThousand(remainder);
  }

  words = words.trim();

  let finalString = words ? `${words} ${currency}` : "";

  if (decimalPart > 0) {
    const decimalWords = convertLessThanThousand(decimalPart);
    const subUnit = currency === "AED" ? "FILS" : currency === "USD" ? "CENTS" : "PAISE";
    finalString += words ? ` AND ${decimalWords} ${subUnit}` : `${decimalWords} ${subUnit}`;
  }

  finalString += " ONLY";

  return (isNegative ? "MINUS " : "") + finalString.toUpperCase().replace(/\s+/g, " ");
}
