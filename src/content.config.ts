import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const md = (dir: string) => glob({ pattern: "**/*.md", base: `./src/content/${dir}` });

const members = defineCollection({
  loader: md("members"),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      role: z.enum(["lead", "researcher", "phd", "master", "student", "alumni"]),
      photo: image().optional(),
      research: z.array(z.string()).default([]),
      links: z
        .object({ scholar: z.url().optional(), github: z.url().optional(), linkedin: z.url().optional() })
        .default({}),
      order: z.number().default(100),
      /** Chỉ hiện trên web khi người đó đồng ý (SPEC §3.2). */
      consent: z.boolean().default(false),
    }),
});

const research = defineCollection({
  loader: md("research"),
  schema: z.object({
    title: z.string(),
    titleEn: z.string().optional(),
    /** Hướng đề xuất chưa được chủ lab duyệt: chỉ hiện khi chạy dev, không lên bản build. */
    draft: z.boolean().default(false),
    /** Mô tả chung một câu; không đưa chi tiết phương pháp (Y_TUONG.md §8.1). */
    summary: z.string(),
    /** Đoạn tầm nhìn dài hơn cho trang Nghiên cứu. Viết "hướng tới", không khẳng định kết quả chưa có. */
    description: z.string().optional(),
    /** Các chủ đề nghiên cứu chính của hướng. */
    topics: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    // Các trường chi tiết để dành cho sau (Y_TUONG.md §7); hiện trang chỉ hiển thị mức chung.
    problem: z.string().optional(),
    approach: z.string().optional(),
    highlights: z.array(z.string()).default([]),
    lead: z.string().optional(),
    related_publications: z.array(z.string()).default([]),
    order: z.number().default(100),
  }),
});

const projects = defineCollection({
  loader: md("projects"),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      kind: z.enum(["product", "project"]),
      summary: z.string(),
      goal: z.string().optional(),
      research: z.array(z.string()).default([]),
      partner: z.string().optional(),
      years: z.string().optional(),
      status: z.enum(["active", "done"]).optional(),
      url: z.url().optional(),
      image: image().optional(),
      facts: z.array(z.string()).default([]),
      /** Chỉ hiện khi đã được phép công bố (SPEC §3.2). */
      public: z.boolean().default(false),
      order: z.number().default(100),
    }),
});

const publications = defineCollection({
  loader: md("publications"),
  schema: z.object({
    title: z.string(),
    authors: z.array(z.string()),
    venue: z.string(),
    year: z.number(),
    type: z.enum(["journal", "conference", "thesis", "patent"]),
    doi: z.string().optional(),
    pdf: z.url().optional(),
    topics: z.array(z.string()).default([]),
  }),
});

const news = defineCollection({
  loader: md("news"),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      date: z.coerce.date(),
      cover: image().optional(),
      summary: z.string(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { members, research, projects, publications, news };
