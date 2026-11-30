/**
 * The CV as plain data (T-072), for the prerendered /cv page. Ported as is
 * from the PDF's source, docs/project-memory/private/cv/cv-source.html
 * (2026-11-27; brought in line with the site the same day, owner), so the page and the PDF say the same: edit both together,
 * then re-export the PDF. No phone number (D35); the email is the site's
 * contact address (D10, never the work email).
 */
export type CvJob = {
  title: string
  org?: string
  dates?: string
  stack?: string
  points: string[]
}

export const cv = {
  name: "Syed Muhammad Hussain",
  role: { lead: "Web Developer —", em: "Front-End, WordPress & Shopify" },
  availability: "Open to remote roles & freelance",
  pdf: { label: "Download PDF", href: "/cv/syed-muhammad-hussain-cv.pdf" },
  summary:
    "Web developer with 3.5+ years of professional experience (since March 2023) building custom WordPress themes, Shopify stores and React applications. I plan, design, build and maintain a full-stack React + Supabase platform on my own, including its growth from a single head office to multiple regions. Currently a Web Developer at Ghost Digital and Data, working on client WordPress, React and Shopify sites.",
  experience: [
    {
      title: "Web Developer",
      org: "Ghost Digital and Data",
      dates: "Aug 2025 – Present",
      stack: "WordPress · ACF · Elementor · React · Shopify · ASP.NET Core",
      points: [
        "Built the agency's own WordPress website.",
        "Redesigned Sterlington Law on a custom WordPress theme with ACF; maintain and optimise it: image optimisation for an image-heavy site, SEO, Google Search Console and performance (LCP).",
        "Designed and built EE Glazing in WordPress and Elementor; developed GDDLTD in React.",
        "Recreated InCloud Data's site in ASP.NET Core after it went down, from screenshots and images of the old pages, in 2–3 days.",
        "Shopify work for HiFi Consultants, including catalogue and pricing updates from product exports and supplier price lists.",
        "Contribute to the company's in-house software products.",
      ],
    },
    {
      title: "Full-Stack Developer (Freelance)",
      org: "Zarrar Cooling Services",
      dates: "Jul 2025 – Present",
      stack: "React · Supabase · PostgreSQL row-level security",
      points: [
        "Planned, designed and built the whole platform alone: a public website with a booking form, plus admin and technician panels.",
        "Grew version 1 from a single head office into a multi-region app: a region ID on every table, Supabase row-level security so each Regional Admin manages only their own region, and a per-table migration rehearsed on a test copy of the real data before going live.",
        "Ongoing maintenance and bug fixes.",
      ],
    },
    {
      title: "Shopify Developer (Contract)",
      org: "Aerosoft Studio",
      dates: "Jun 2025 – Aug 2025",
      stack: "Shopify · Kalles theme · React · Node.js",
      points: [
        "Customised the store's Kalles theme and uploaded the product catalogue.",
        "Shared listings, pricing, images and descriptions with partner stores through a product-data API, so every store sells from the same data.",
        "Built a React and Node.js dashboard that syncs the partner stores' orders into one place for fulfilment from the central warehouse.",
        "Set up the order-fulfilment workflow: label generation, picking, packing, shipping, returns, damaged orders and payment gateways.",
      ],
    },
    {
      title: "React Developer (Freelance)",
      org: "Toiyabe",
      dates: "Mar 2024 – Apr 2024",
      points: ["Redesigned existing pages, built new ones and fixed UI/UX issues in the admin panel of an existing React site."],
    },
    {
      title: "Front-End & WordPress Developer",
      org: "Axie Consulting",
      dates: "Mar 2023 – Apr 2025",
      stack: "Joined as Junior Front-End Developer · WordPress · WooCommerce · React",
      points: [
        "Developed the company's own website.",
        "Rebuilt CoDev's existing website as a custom WordPress theme.",
        "Delivered WooCommerce and custom-theme WordPress sites for business clients.",
        "Built pages and components for React sites for the Senate of Pakistan and SCO, as part of a team.",
      ],
    },
    {
      title: "Earlier",
      points: [
        "Warehouse In-charge (6-month contract), Fatima Fertilizers Group, 2022 – 2023: stock, staff, dealers and ledgers.",
        "Freelancer on Fiverr and Upwork, 2020 – 2022: graphic design, video editing and SEO; self-taught WordPress, HTML, CSS and JavaScript from 2021.",
      ],
    },
  ] satisfies CvJob[],
  skills: [
    { label: "Front-End", items: "HTML, CSS, JavaScript, React" },
    { label: "WordPress", items: "Custom themes, plugins, ACF, Elementor, WooCommerce, headless WordPress with React (local demo)" },
    { label: "Shopify", items: "Liquid, theme customisation, product setup, order fulfilment, payment gateways, catalogue and pricing updates" },
    { label: "Back-End", items: "Supabase, PostgreSQL row-level security, data migrations, ASP.NET Core (one site rebuild)" },
    { label: "Site care", items: "Image optimisation, technical SEO, Google Search Console, performance / LCP" },
    { label: "Design", items: "UI/UX design, Photoshop, Illustrator" },
    { label: "Tools", items: "Git, Python (scripting and automation), AI-assisted development: Claude Code, Cursor, Antigravity" },
  ],
  education: [
    { title: "MS in Information Technology", org: "University of the People", dates: "Expected 2027" },
    { title: "Certification, Information Technology", org: "National Vocational and Technical Training Commission (NAVTTC)", dates: "2021" },
  ],
  certificates: [
    { title: "Google IT Automation with Python", org: "Professional Certificate, Google · Coursera", dates: "2023" },
    { title: "PCAP: Programming Essentials in Python (course)", org: "Cisco Networking Academy", dates: "2023" },
    { title: "4 WordPress guided projects (full website, SEO, business blog)", org: "Coursera Project Network", dates: "2025" },
  ],
} as const

/** /cv page head (T-072). Indexed (owner's default). */
export const cvPage = {
  heading: { lead: "Curriculum", em: "vitae" },
  description:
    "CV of Syed Muhammad Hussain, a Front-end, WordPress and Shopify web developer in Lahore: experience since March 2023, skills, education and certificates. Open to remote roles and freelance.",
  /** Under Contact: the recruiter path to /cv. */
  remoteRoles: { lead: "Hiring for a remote role?", label: "View my CV", href: "/cv/" },
} as const
