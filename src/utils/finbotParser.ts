import {
  Category,
  ExpenseCategory,
  IncomeCategory,
  PaymentMethod,
  TransactionType,
} from '../types/finance';

export interface ParsedChatTransaction {
  type: TransactionType;
  title: string;
  amount: number;
  category: Category;
  paymentMethod: PaymentMethod;
  date: string;
}

const QUESTION_PATTERN =
  /\?$|^(what|where|which|who|why|how|tell|show|explain|analyze|compare|list)\b|\b(kitna|kitne|kitni|kahan|kaha|kya|kaun|kab|kaise|kyu|kyon|how much|how many|batao|bata do|sabse zyada|top income)\b/i;

const INCOME_SIGNAL_PATTERN =
  /\b(income|salary|freelance|bonus|refund|cashback|dividend|interest|earned|earn|received|receive|credited|credit(?!\s*card)|mila|mili|mile|aaya|aayi|kamaya|becha)\b/i;

const TRANSACTION_INTENT_PATTERN =
  /\b(add|log|record|save|spent|spend|paid|pay|bought|buy|kharch|kharcha|diya|diye|expense|received|receive|earned|earn|credited|credit|salary|freelance|bonus|refund|cashback|mila|mili|mile|aaya|aayi|income|via|upi|gpay|phonepe|paytm|cash|credit card|debit card|bank transfer)\b/i;

const AMOUNT_REGEX =
  /(?:₹|rs\.?|inr|\$|€|£)?\s*(\d{1,3}(?:,\d{2,3})+|\d+(?:\.\d{1,2})?)\s*(k)?\s*(?:₹|rs\.?|inr|rupees|rupaye|\$|usd|eur|gbp)?/i;

function detectPaymentMethod(text: string): PaymentMethod {
  const lower = text.toLowerCase();
  if (/\b(upi|gpay|google pay|phonepe|paytm|bhim)\b/.test(lower)) {
    return 'UPI';
  }
  if (/\b(credit card|credit)\b/.test(lower)) {
    return 'Credit Card';
  }
  if (/\b(debit card|debit|atm card|card)\b/.test(lower)) {
    return 'Debit Card';
  }
  if (/\b(bank transfer|neft|imps|rtgs|netbanking|net banking|bank|transfer)\b/.test(lower)) {
    return 'Bank Transfer';
  }
  if (/\b(cash|nakad)\b/.test(lower)) {
    return 'Cash';
  }
  return 'UPI';
}

function detectIncomeCategory(text: string): IncomeCategory {
  const lower = text.toLowerCase();
  if (/\b(salary|paycheck|stipend|wages|tankhwa)\b/.test(lower)) return 'Salary';
  if (/\b(freelance|client|consulting|project|gig)\b/.test(lower)) return 'Freelance';
  if (/\b(business|sales|revenue|shop|store|profit)\b/.test(lower)) return 'Business';
  if (/\b(investment|dividend|interest|stock|stocks|mutual fund|sip|crypto|fd|returns)\b/.test(lower)) {
    return 'Investment';
  }
  return 'Other Income';
}

function detectExpenseCategory(text: string): ExpenseCategory {
  const lower = text.toLowerCase();
  if (
    /\b(lunch|dinner|breakfast|brunch|food|meal|snack|snacks|chai|tea|coffee|cafe|restaurant|hotel|zomato|swiggy|blinkit|zepto|instamart|grocery|groceries|sabzi|milk|bread|pizza|burger|biryani|khana|nashta|dawat)\b/.test(
      lower
    )
  ) {
    return 'Food & Dining';
  }
  if (
    /\b(uber|ola|rapido|auto|rickshaw|cab|taxi|metro|bus|train|petrol|diesel|fuel|parking|toll|commute|transport|bike|car)\b/.test(
      lower
    )
  ) {
    return 'Transportation';
  }
  if (
    /\b(shopping|amazon|flipkart|myntra|clothes|shirt|shoes|jeans|watch|bag|electronics|gadget|phone|mall|kapde)\b/.test(
      lower
    )
  ) {
    return 'Shopping';
  }
  if (
    /\b(movie|cinema|netflix|spotify|prime|hotstar|youtube|game|gaming|concert|party|club|fun|entertainment)\b/.test(
      lower
    )
  ) {
    return 'Entertainment';
  }
  if (
    /\b(bill|bills|electricity|light|bijli|water|pani|gas|cylinder|wifi|broadband|internet|recharge|mobile|jio|airtel|vi|rent|maintenance|emi|utility|utilities)\b/.test(
      lower
    )
  ) {
    return 'Bills & Utilities';
  }
  if (
    /\b(doctor|hospital|clinic|medicine|medicines|pharmacy|medical|health|dawai|checkup|lab|dentist|gym)\b/.test(
      lower
    )
  ) {
    return 'Healthcare';
  }
  if (
    /\b(book|books|course|tuition|school|college|fees|exam|udemy|coursera|stationery|study)\b/.test(
      lower
    )
  ) {
    return 'Education';
  }
  if (
    /\b(flight|stay|trip|vacation|holiday|ticket|irctc|makemytrip|goibibo|booking|travel|resort)\b/.test(
      lower
    )
  ) {
    return 'Travel';
  }
  return 'Other Expenses';
}

function toTitleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function extractTitle(
  raw: string,
  amountMatchText: string,
  fallbackCategory: Category
): string {
  let cleaned = raw
    .replace(amountMatchText, ' ')
    .replace(
      /\b(via|by|using|through|with)\s+(upi|gpay|google pay|phonepe|paytm|bhim|credit card|debit card|bank transfer|netbanking|net banking|cash|card)\b/gi,
      ' '
    )
    .replace(
      /\b(upi|gpay|google pay|phonepe|paytm|bhim|credit card|debit card|bank transfer|netbanking|net banking|cash)\b/gi,
      ' '
    )
    .replace(
      /\b(add|log|record|save|entry|transaction|expense|income|spent|spend|paid|pay|bought|buy|received|receive|earned|earn|credited|credit|got|kharch|kharcha|diya|diye|mila|mili|mile|aaya|aayi|hua|kiya|yesterday|today)\b/gi,
      ' '
    )
    .replace(/\b(for|on|in|at|to|from|of|the|a|an|ka|ke|ki|ko|mein|me|pe|par|se|rs|inr|rupees|rupaye)\b/gi, ' ')
    .replace(/[₹$€£.,\-:;!?/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length < 2) {
    return fallbackCategory;
  }

  return toTitleCase(cleaned).slice(0, 60);
}

export function parseChatTransactionIntent(
  input: string
): ParsedChatTransaction | null {
  const trimmed = input.trim();
  if (!trimmed || QUESTION_PATTERN.test(trimmed)) {
    return null;
  }

  if (!TRANSACTION_INTENT_PATTERN.test(trimmed)) {
    return null;
  }

  const amountMatch = trimmed.match(AMOUNT_REGEX);
  if (!amountMatch || !amountMatch[1]) {
    return null;
  }

  const rawNum = Number(amountMatch[1].replace(/,/g, ''));
  if (!Number.isFinite(rawNum) || rawNum <= 0) {
    return null;
  }

  const multiplier = amountMatch[2]?.toLowerCase() === 'k' ? 1000 : 1;
  const amount = Math.round(rawNum * multiplier * 100) / 100;
  if (amount <= 0 || amount > 1_000_000_000) {
    return null;
  }

  const type: TransactionType = INCOME_SIGNAL_PATTERN.test(trimmed)
    ? 'income'
    : 'expense';

  const category: Category =
    type === 'income'
      ? detectIncomeCategory(trimmed)
      : detectExpenseCategory(trimmed);

  const paymentMethod = detectPaymentMethod(trimmed);
  const title = extractTitle(trimmed, amountMatch[0], category);

  const dateObj = new Date();
  if (/\byesterday\b/i.test(trimmed)) {
    dateObj.setDate(dateObj.getDate() - 1);
  }

  return {
    type,
    title,
    amount,
    category,
    paymentMethod,
    date: dateObj.toISOString(),
  };
}
