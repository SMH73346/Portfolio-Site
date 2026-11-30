import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("work", "routes/work.tsx"),
  route("about", "routes/about.tsx"),
  route("cv", "routes/cv.tsx"),
  route("work/:slug", "routes/work.$slug.tsx"),
  route("notes", "routes/notes.tsx"),
  route("notes/:slug", "routes/notes.$slug.tsx"),
  route("privacy", "routes/privacy.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
