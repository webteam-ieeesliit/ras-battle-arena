import type { MetadataRoute } from "next";

/** Search engines: the landing page and its sections, never the admin area or APIs. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/register/api"],
    },
  };
}
