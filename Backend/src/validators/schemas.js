const { z } = require("zod");

const ASSET_TYPES = [
  "Bank Account",
  "Gold",
  "Stocks",
  "Real Estate",
  "Mutual Funds",
];
const WEALTH_ASSET_TYPES = ["MutualFund", "Stocks", "Gold"];
const GOAL_PRIORITIES = ["Low", "Medium", "High"];
const SIP_STATUSES = ["Active", "Paused", "Stopped"];

const strictNumber = z.preprocess((val) => {
  if (typeof val === "number") return val;
  if (typeof val === "string" && val.trim() !== "") return Number(val);
  return NaN;
}, z.number({ message: "Must be a valid number" }).finite("Must be a finite number"));

const positiveAmount = strictNumber.refine((n) => n > 0, {
  message: "Amount must be greater than 0",
});

const nonNegativeNumber = strictNumber.refine((n) => n >= 0, {
  message: "Value cannot be negative",
});

const strictDate = z.preprocess((val) => {
  if (val instanceof Date) return val;
  if (typeof val === "string" && val.trim() !== "") return new Date(val);
  return new Date(NaN);
}, z.date({ message: "Valid target date is required" }));

const optionalNonNegativeNumber = z
  .union([z.literal(""), z.null(), nonNegativeNumber])
  .optional()
  .transform((v) =>
    v === "" || v === null || v === undefined ? undefined : v,
  );

const optionalPhoneString = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v) => {
    if (v === null || v === undefined) return undefined;
    const trimmed = String(v).trim();
    return trimmed === "" ? undefined : trimmed;
  });

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().email("Invalid email address").toLowerCase(),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email("Invalid email address").toLowerCase(),
  password: z.string().min(1, "Password is required").max(128),
});

const otpLoginVerifySchema = z.object({
  email: z.string().trim().email("Invalid email address").toLowerCase(),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit code"),
});

const otpTransactionVerifySchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit code"),
});

const setProfileSchema = z.object({
  age: optionalNonNegativeNumber,
  riskProfile: z
    .union([z.literal(""), z.enum(["Aggressive", "Balanced", "Conservative"])])
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  monthlyIncome: nonNegativeNumber,
  bills: nonNegativeNumber,
  food: nonNegativeNumber,
  health: nonNegativeNumber,
  lifestyle: nonNegativeNumber,
  misc: nonNegativeNumber,
  obligations: nonNegativeNumber,
  savings: nonNegativeNumber,
  transport: nonNegativeNumber,
  number: optionalPhoneString,
  emergencyEmail: z
    .union([z.literal(""), z.string().trim().email("Invalid emergency email")])
    .optional()
    .transform((v) => (v === "" ? undefined : v)),
  emergencyNumber: optionalPhoneString,
  duressPin: z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((v) => {
      if (v === null || v === undefined) return undefined;
      const s = String(v).trim();
      return s === "" ? undefined : s;
    }),
});

const addAssetSchema = z.object({
  type: z.enum(ASSET_TYPES, { message: "Invalid asset type" }),
  currentValue: positiveAmount,
  institution: z.string().trim().max(100).optional(),
});

const updateAssetSchema = z
  .object({
    type: z.enum(ASSET_TYPES).optional(),
    currentValue: nonNegativeNumber.optional(),
    institution: z.string().trim().max(100).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field is required to update",
  });

const addTransactionSchema = z.object({
  type: z
    .enum(["Expense", "Lumpsum", "SIP", "Transfer", "Withdraw"])
    .optional(),
  amount: positiveAmount,
  category: z.string().trim().min(1, "Category is required").max(60),
  description: z.string().trim().max(200).optional(),
});

const addGoalSchema = z.object({
  goalName: z.string().trim().min(1, "Goal name is required").max(100),
  targetAmount: positiveAmount,
  currentProgress: nonNegativeNumber.default(0),
  targetDate: strictDate,
  priority: z.enum(GOAL_PRIORITIES).default("Medium"),
});

const updateGoalSchema = z
  .object({
    goalName: z.string().trim().min(1).max(100).optional(),
    targetAmount: positiveAmount.optional(),
    currentProgress: nonNegativeNumber.optional(),
    targetDate: strictDate.optional(),
    priority: z.enum(GOAL_PRIORITIES).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field is required to update",
  });

const addDebtSchema = z
  .object({
    debtName: z.string().trim().min(1, "Debt name is required").max(100),
    totalAmount: positiveAmount,
    remainingBalance: nonNegativeNumber,
    monthlyEMI: positiveAmount,
  })
  .refine((d) => d.remainingBalance <= d.totalAmount, {
    message: "Remaining balance cannot exceed total amount",
    path: ["remainingBalance"],
  });

const updateDebtSchema = z
  .object({
    debtName: z.string().trim().min(1).max(100).optional(),
    totalAmount: positiveAmount.optional(),
    remainingBalance: nonNegativeNumber.optional(),
    monthlyEMI: positiveAmount.optional(),
    paymentAmount: positiveAmount.optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field is required to update",
  });

const addLumpsumSchema = z.object({
  transactionType: z.string().optional(),
  amount: positiveAmount,
  assetType: z.enum(WEALTH_ASSET_TYPES, { message: "Invalid asset type" }),
  fundName: z.string().trim().min(1, "Fund/Asset name is required").max(150),
  purchaseDate: z.string().optional(),
  reason: z.string().trim().max(300).optional(),
  pin: z.string().min(1, "PIN is required"),
});

const addSipSchema = z.object({
  transactionType: z.string().optional(),
  amount: positiveAmount,
  assetType: z.enum(WEALTH_ASSET_TYPES, { message: "Invalid asset type" }),
  fundName: z.string().trim().min(1, "Fund/Asset name is required").max(150),
  sipDate: strictNumber
    .refine((n) => Number.isInteger(n) && n >= 1 && n <= 31, {
      message: "SIP date must be between 1 and 31",
    }),
  reason: z.string().trim().max(300).optional(),
  pin: z.string().min(1, "PIN is required"),
});

const transferWithdrawSchema = z
  .object({
    transactionType: z.enum(["Transfer", "Redeem", "MakeTransaction"]),
    amount: positiveAmount,
    investmentId: z.string().trim().optional(),
    sourceType: z.string().trim().optional(),
    assetType: z.string().trim().optional(),
    fundName: z.string().trim().max(150).optional(),
    destinationType: z.string().trim().optional(),
    destAccountNumber: z.string().trim().max(40).optional(),
    destIfsc: z.string().trim().max(20).optional(),
    destBankName: z.string().trim().max(100).optional(),
    transactionDate: z.string().optional(),
    description: z.string().trim().max(200).optional(),
    category: z.string().trim().max(60).optional(),
    reason: z.string().trim().max(300).optional(),
    pin: z.string().min(1, "PIN is required"),
  })
  .superRefine((data, ctx) => {
    if (data.transactionType === "Redeem" && !data.investmentId) {
      ctx.addIssue({
        code: "custom",
        path: ["investmentId"],
        message: "Please select an investment to redeem from.",
      });
    }
    if (data.transactionType === "Transfer") {
      if (!data.destAccountNumber) {
        ctx.addIssue({
          code: "custom",
          path: ["destAccountNumber"],
          message: "Destination account number is required.",
        });
      }
      if (!data.destIfsc) {
        ctx.addIssue({
          code: "custom",
          path: ["destIfsc"],
          message: "Destination IFSC code is required.",
        });
      }
      if (!data.destBankName) {
        ctx.addIssue({
          code: "custom",
          path: ["destBankName"],
          message: "Destination bank name is required.",
        });
      }
    }
    if (data.transactionType === "MakeTransaction") {
      if (!data.category) {
        ctx.addIssue({
          code: "custom",
          path: ["category"],
          message: "Category is required for expenses.",
        });
      }
      if (!data.description) {
        ctx.addIssue({
          code: "custom",
          path: ["description"],
          message: "Description is required for expenses.",
        });
      }
    }
  });

const updateSipStatusSchema = z.object({
  status: z.enum(SIP_STATUSES),
});

module.exports = {
  registerSchema,
  loginSchema,
  otpLoginVerifySchema,
  otpTransactionVerifySchema,
  setProfileSchema,
  addAssetSchema,
  updateAssetSchema,
  addTransactionSchema,
  addGoalSchema,
  updateGoalSchema,
  addDebtSchema,
  updateDebtSchema,
  addLumpsumSchema,
  addSipSchema,
  transferWithdrawSchema,
  updateSipStatusSchema,
};
