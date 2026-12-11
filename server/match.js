// Ranks jobs by how many of their required skills appear in the resume text.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const has = (text, skill) =>
  new RegExp(`(^|[^a-z0-9+#])${escape(skill.toLowerCase())}($|[^a-z0-9+#])`).test(text);

export function matchJobs(resumeText, jobs) {
  const text = resumeText.toLowerCase();
  return jobs
    .map((job) => {
      const skills = job.skills.split(',').map((s) => s.trim()).filter(Boolean);
      const matched = skills.filter((s) => has(text, s));
      const score = skills.length ? Math.round((matched.length / skills.length) * 100) : 0;
      return { ...job, matched, missing: skills.filter((s) => !matched.includes(s)), score };
    })
    .filter((job) => job.score > 0)
    .sort((a, b) => b.score - a.score);
}
