/**
 * Certificates section (D32; FOLIO Certificates.dc.html, direction 1a).
 * Plain data, in the owner's order: Google IT Automation, PCAP, then the
 * WordPress guided projects. Source: the owner's certificate PDFs,
 * inventoried in docs/project-memory/private/certificates/README.md
 * (2026-10-16). Only certificates the owner holds. `verify` is set only where
 * the issuer gives a real verification link (PCAP has none: owner,
 * 2026-10-25, C-008). `image` is the key under certificates/ in app/content/images.ts
 * (tools/images/sources.mjs maps it to the PDF).
 */

export type Certificate = {
  title: string
  year: string
  /** Image key (certificates/<image>), made by `npm run images`. */
  image: string
  /** Verification page on the issuer's site. Omitted when there is none. */
  verify?: string
}

export type CertificateGroup = {
  /** Programme name. */
  programme: string
  issuer: string
  items: Certificate[]
}

export const certificateGroups = [
  {
    programme: "Google IT Automation with Python",
    issuer: "Google · Coursera",
    items: [
      { title: "Google IT Automation with Python — Professional Certificate", image: "google-it-automation", year: "2023", verify: "https://coursera.org/verify/professional-cert/E48JFBRAQTDX" },
      { title: "Crash Course on Python", image: "crash-course-on-python", year: "2023", verify: "https://coursera.org/verify/2BMD2AJTAASS" },
      { title: "Using Python to Interact with the Operating System", image: "python-operating-system", year: "2023", verify: "https://coursera.org/verify/LSXEW7GYMG2L" },
      { title: "Introduction to Git and GitHub", image: "git-and-github", year: "2023", verify: "https://coursera.org/verify/P2CZSNJ9D77M" },
      { title: "Troubleshooting and Debugging Techniques", image: "troubleshooting-debugging", year: "2023", verify: "https://coursera.org/verify/SLD3FUB59KKW" },
      { title: "Configuration Management and the Cloud", image: "configuration-management-cloud", year: "2023", verify: "https://coursera.org/verify/4G88TF57DB7F" },
      { title: "Automating Real-World Tasks with Python", image: "automating-real-world-tasks", year: "2023", verify: "https://coursera.org/verify/ZGXSZ7HZG65H" },
    ],
  },
  {
    programme: "PCAP: Programming Essentials in Python",
    issuer: "Cisco Networking Academy with OpenEDG Python Institute",
    items: [
      // The course's Statement of Achievement, not the PCAP certification exam.
      { title: "PCAP: Programming Essentials in Python (course)", image: "pcap-programming-essentials", year: "2023" },
    ],
  },
  {
    programme: "WordPress guided projects",
    issuer: "Coursera Project Network",
    items: [
      { title: "Build a Full Website using WordPress", image: "wordpress-full-website", year: "2025", verify: "https://coursera.org/verify/ZBFG4GX9QLXU" },
      { title: "Build a free website with WordPress", image: "wordpress-free-website", year: "2025", verify: "https://coursera.org/verify/VY6CU2DGUSGR" },
      { title: "Increase SEO Traffic with WordPress", image: "wordpress-seo-traffic", year: "2025", verify: "https://coursera.org/verify/IHCVVH4HW1UM" },
      { title: "Use WordPress to Create a Blog for your Business", image: "wordpress-business-blog", year: "2025", verify: "https://coursera.org/verify/UKPCR18L3U36" },
    ],
  },
] as const satisfies readonly CertificateGroup[]
