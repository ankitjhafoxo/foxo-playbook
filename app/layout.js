import "./globals.css";

export const metadata = {
  title: "FOXO Playbook | MODE v1.0",
  description: "Preventive longevity intelligence platform — Foundation + 3 Agents, Anti-Hallucination Engineered. Biomarker analysis, system mapping, and personalised roadmaps.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
