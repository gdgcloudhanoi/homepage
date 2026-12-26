import { describe, expect, it } from "vitest";

import {
  checkRegistration,
  emptyRegistration,
  readRegistration,
  type RegistrationErrors,
} from "@/lib/registration/schema";

import { registrationForm } from "./support/documents";

const check = (change: Record<string, string | string[] | null> = {}) =>
  checkRegistration(readRegistration(registrationForm(change)));

describe("the registration form", () => {
  it("becomes the values to store", () => {
    expect(check({ topics: ["rag", "agents", "rag"] }).data).toEqual({
      name: "Người Bí Mật",
      email: "private.person@example.com",
      phone: "0912 345 678",
      birthYear: 2001,
      company: "Công ty Kín",
      title: "",
      linkedin: "https://linkedin.com/in/private-person",
      gender: "unspecified",
      role: "student",
      level: "new",
      topics: ["rag", "agents"],
      laptop: true,
      question: "Dòng một\nDòng <b>hai</b>",
      terms: true,
      updates: false,
    });
  });

  it("tells what is wrong with each field when it is empty", () => {
    expect(readRegistration(new FormData())).toEqual(emptyRegistration);
    expect(checkRegistration(emptyRegistration).errors).toEqual({
      name: "Vui lòng nhập họ và tên",
      email: "Vui lòng nhập email",
      birthYear: "Nhập năm sinh gồm 4 chữ số",
      gender: "Vui lòng chọn giới tính",
      role: "Vui lòng chọn vai trò của bạn",
      level: "Vui lòng chọn mức độ kinh nghiệm",
      terms: "Bạn cần đồng ý với Điều khoản tham gia GDG",
    });
  });

  const linkedin = "Nhập đường dẫn hồ sơ LinkedIn, ví dụ https://www.linkedin.com/in/…";
  it.each<[Record<string, string | string[]>, RegistrationErrors]>([
    [{ name: "a".repeat(101) }, { name: "Tối đa 100 ký tự" }],
    [{ name: "\u0000 \n" }, { name: "Vui lòng nhập họ và tên" }],
    [{ email: "a@example.com, b@example.com" }, { email: "Email không hợp lệ" }],
    [{ email: "a@example.com\r\nBcc: b@example.com" }, { email: "Email không hợp lệ" }],
    [{ email: `${"a".repeat(250)}@example.com` }, { email: "Email quá dài" }],
    [{ phone: "123" }, { phone: "Số điện thoại không hợp lệ" }],
    [{ birthYear: "1899" }, { birthYear: "Năm sinh không hợp lệ" }],
    [{ birthYear: "9999" }, { birthYear: "Năm sinh không hợp lệ" }],
    [{ linkedin: "https://linkedin.com.example.com/in/a" }, { linkedin }],
    [{ linkedin: "javascript:alert(1)//linkedin.com" }, { linkedin }],
    [{ linkedin: `linkedin.com/in/${"ệ".repeat(60)}` }, { linkedin }],
    [{ role: "admin" }, { role: "Vui lòng chọn vai trò của bạn" }],
    [{ topics: ["agents", "x"] }, { topics: "Chủ đề không hợp lệ" }],
    [{ topics: Array(50).fill("agents") }, { topics: "Chủ đề không hợp lệ" }],
    [{ question: "a".repeat(1001) }, { question: "Tối đa 1000 ký tự" }],
  ])("refuses %j", (change, errors) => expect(check(change)).toEqual({ errors }));

  it("counts a line break as the browser does", () => {
    expect(check({ question: "a\r\n".repeat(499) + "aa" }).data?.question).toHaveLength(1000);
  });

  it("puts what belongs on one line on one line", () => {
    expect(check({ name: "An\r\n- Vé:\u0007 giả", company: " A\t\tB " }).data).toMatchObject({
      name: "An - Vé: giả",
      company: "A B",
    });
  });

  it("keeps no more of a text than it can need, and no files or other fields", () => {
    const form = registrationForm({ question: "a".repeat(1_000_000), extra: "x" });
    form.set("name", new File(["x"], "x.txt"));
    const values = readRegistration(form);
    expect(values.question).toHaveLength(4_000);
    expect(values.name).toBe("");
    expect(Object.keys(values).sort()).toEqual(Object.keys(emptyRegistration).sort());
  });
});
