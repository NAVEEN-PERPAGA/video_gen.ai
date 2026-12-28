import { published } from "@/app/_seo/showcase";
import type { MetadataRoute } from "next";
import { articles } from "@/app/_seo/articles";
import { LEGAL_UPDATED } from "@/app/_seo/company-page";
import { MODELS_UPDATED, modelPages } from "@/app/_seo/model-pages";
import { absoluteUrl, companyLinks, toolLinks } from "@/lib/site";

// The blog index changes whenever any article does. ISO dates sort as strings.
const BLOG_UPDATED = articles.map((a) => a.updated).sort().at(-1);

export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const videos: MetadataRoute.Sitemap = [];
  try {
    for await (const clip of published()) {
      videos.push({ url: absoluteUrl(`/explore/${clip.id}`) });
    }
  } catch {
    console.warn("Gallery unavailable while building sitemap");
  }
  return [
    ...videos,
    ...toolLinks.map((l) => ({
      url: absoluteUrl(l.href),
      lastModified: l.updated,
    })),
    // Changes whenever an admin uploads a video, so no fixed lastModified.
    { url: absoluteUrl("/explore") },
    { url: absoluteUrl("/models"), lastModified: MODELS_UPDATED },
    ...modelPages.map((m) => ({
      url: absoluteUrl(`/models/${m.slug}`),
      lastModified: m.updated,
    })),
    { url: absoluteUrl("/blog"), lastModified: BLOG_UPDATED },
    ...articles.map((a) => ({
      url: absoluteUrl(a.path),
      lastModified: a.updated,
    })),
    ...companyLinks.map((l) => ({
      url: absoluteUrl(l.href),
      lastModified: "updated" in l ? l.updated : LEGAL_UPDATED,
    })),
  ];
}
