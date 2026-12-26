import { z } from "zod";

// The form, for the browser and for the server, which checks everything again. The stored values
// are those of `registrations` in the backend's docs/DATA.md.

export const roles = [
  { value: "developer", label: "Lập trình viên / Kỹ sư phần mềm" },
  { value: "cloud", label: "Kỹ sư Cloud / DevOps / SRE" },
  { value: "data-ai", label: "Kỹ sư Data / AI / ML" },
  { value: "security", label: "Kỹ sư bảo mật" },
  { value: "non-tech", label: "Product, thiết kế, kinh doanh" },
  { value: "student", label: "Sinh viên" },
  { value: "other", label: "Khác" },
] as const;

export const genders = [
  { value: "male", label: "Nam" },
  { value: "female", label: "Nữ" },
  { value: "other", label: "Khác" },
  { value: "unspecified", label: "Không muốn tiết lộ" },
] as const;

export const levels = [
  { value: "new", label: "Mới bắt đầu", hint: "Chưa từng sử dụng" },
  { value: "some", label: "Đã thử", hint: "Đã dùng thử một vài dịch vụ" },
  { value: "daily", label: "Thường xuyên", hint: "Sử dụng trong công việc" },
  { value: "certified", label: "Chuyên sâu", hint: "Đã có chứng chỉ Google Cloud" },
] as const;

export const topics = [
  { value: "agents", label: "AI agent & Agent Development Kit (ADK)" },
  { value: "gemini", label: "Gemini API & AI tạo sinh" },
  { value: "ai-coding", label: "Lập trình cùng AI với Gemini CLI" },
  { value: "rag", label: "RAG & Vertex AI" },
  { value: "security", label: "Bảo mật ứng dụng AI & Cloud" },
  { value: "scale", label: "Mở rộng hệ thống với Cloud Run & GKE" },
  { value: "data", label: "Dữ liệu & BigQuery" },
  { value: "firebase", label: "Firebase & Flutter" },
] as const;

/** For the `maxLength` of the inputs. */
export const maxLengths = {
  name: 100,
  email: 254,
  phone: 32,
  birthYear: 4,
  company: 100,
  title: 100,
  linkedin: 200,
  question: 1000,
} as const;

const atMost = (max: number) => `Tối đa ${max} ký tự`;

/** One line of text: a line break or control character in it was not typed into the form. */
const line = z.string().transform((value) => value.replace(/[\s\p{Cc}]+/gu, " ").trim());

const choice = <const T extends string>(options: readonly { value: T }[], error: string) =>
  z.string().pipe(
    z.enum(
      options.map(({ value }) => value),
      error,
    ),
  );

const linkedinError = "Nhập đường dẫn hồ sơ LinkedIn, ví dụ https://www.linkedin.com/in/…";

export const registrationSchema = z.object({
  name: line.pipe(
    z
      .string()
      .min(1, "Vui lòng nhập họ và tên")
      .max(maxLengths.name, atMost(maxLengths.name)),
  ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Vui lòng nhập email")
    .pipe(z.email("Email không hợp lệ").max(maxLengths.email, "Email quá dài")),
  // 8 to 15 digits, with single spaces, dots or dashes between them if any.
  phone: z
    .string()
    .trim()
    .regex(/^(\+?(\d[ .-]?){7,14}\d)?$/, "Số điện thoại không hợp lệ"),
  birthYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Nhập năm sinh gồm 4 chữ số")
    .transform(Number)
    .refine(
      (year) => year >= 1900 && year <= new Date().getFullYear(),
      "Năm sinh không hợp lệ",
    ),
  company: line.pipe(z.string().max(maxLengths.company, atMost(maxLengths.company))),
  title: line.pipe(z.string().max(maxLengths.title, atMost(maxLengths.title))),
  linkedin: z
    .string()
    .trim()
    .transform((value) => (value && !/^https?:\/\//i.test(value) ? `https://${value}` : value))
    .pipe(
      z.union([
        z.literal(""),
        z
          .url({
            protocol: /^https?$/,
            hostname: /^([a-z0-9-]+\.)*linkedin\.com$/i,
            normalize: true,
            error: linkedinError,
          })
          .max(maxLengths.linkedin, linkedinError),
      ]),
    ),
  gender: choice(genders, "Vui lòng chọn giới tính"),
  role: choice(roles, "Vui lòng chọn vai trò của bạn"),
  level: choice(levels, "Vui lòng chọn mức độ kinh nghiệm"),
  topics: z
    .array(choice(topics, "Chủ đề không hợp lệ"))
    .max(topics.length, "Chủ đề không hợp lệ")
    .transform((values) => [...new Set(values)]),
  laptop: z.boolean(),
  question: z
    .string()
    // A form sends every line break as two characters, and the browser counts one.
    .transform((value) =>
      value
        .replace(/\r\n?/g, "\n")
        .replace(/[^\P{Cc}\n\t]/gu, "")
        .trim(),
    )
    .pipe(z.string().max(maxLengths.question, atMost(maxLengths.question))),
  terms: z.boolean().refine((checked) => checked, "Bạn cần đồng ý với Điều khoản tham gia GDG"),
  updates: z.boolean(),
});

/** The form as typed. */
export type RegistrationValues = z.input<typeof registrationSchema>;
/** The form as checked. */
export type Registration = z.output<typeof registrationSchema>;
export type RegistrationField = keyof RegistrationValues;
export type RegistrationErrors = Partial<Record<RegistrationField, string>>;

export const emptyRegistration: RegistrationValues = {
  name: "",
  email: "",
  phone: "",
  birthYear: "",
  company: "",
  title: "",
  linkedin: "",
  gender: "",
  role: "",
  level: "",
  topics: [],
  laptop: false,
  question: "",
  terms: false,
  updates: false,
};

/** The hidden input with the id of the event. */
export const eventField = "eventId";
/** An input that people cannot see and programs like to fill in. */
export const honeypotField = "website";

// More than any field may hold, so a longer text still fails its own limit.
const LONGEST = 4_000;

/** The fields of the form and nothing else, none longer than the checks can take. */
export function readRegistration(form: FormData): RegistrationValues {
  const text = (value: FormDataEntryValue | null) =>
    typeof value === "string" ? value.slice(0, LONGEST) : "";
  const field = (name: RegistrationField) => text(form.get(name));
  return {
    name: field("name"),
    email: field("email"),
    phone: field("phone"),
    birthYear: field("birthYear"),
    company: field("company"),
    title: field("title"),
    linkedin: field("linkedin"),
    gender: field("gender"),
    role: field("role"),
    level: field("level"),
    topics: form
      .getAll("topics")
      .slice(0, topics.length + 1)
      .map(text),
    laptop: form.has("laptop"),
    question: field("question"),
    terms: form.has("terms"),
    updates: form.has("updates"),
  };
}

/** The checked form, or the first message of each wrong field. */
export function checkRegistration(
  values: RegistrationValues,
): { data: Registration; errors?: never } | { data?: never; errors: RegistrationErrors } {
  const parsed = registrationSchema.safeParse(values);
  if (parsed.success) return { data: parsed.data };
  const errors: RegistrationErrors = {};
  for (const { path, message } of parsed.error.issues) {
    errors[path[0] as RegistrationField] ??= message;
  }
  return { errors };
}

type Registered = { status: "registered"; name: string; email: string; role: Registration["role"] };

/** What the Server Action answers. `values` fill the form again, which React empties. */
export type RegistrationState =
  | { status: "idle" }
  | { status: "invalid"; errors: RegistrationErrors; values: RegistrationValues }
  /** The ticket is in the mail. */
  | (Registered & { mail: "sent" })
  /** Registered, but the mail did not go out: the page has to show the ticket now. */
  | (Registered & { mail: "failed"; ticket: string })
  | { status: "duplicate"; values: RegistrationValues }
  | { status: "too_many"; values: RegistrationValues }
  /** Something is wrong here, and nothing is known to be stored. */
  | { status: "unavailable"; values: RegistrationValues }
  /** Not open, or not open yet, or no such event. */
  | { status: "closed" };

export const initialRegistration: RegistrationState = { status: "idle" };
