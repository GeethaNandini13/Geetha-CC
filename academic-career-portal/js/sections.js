/* Section definitions. Add a field here and it appears in the form, details view and search. */
const dueBadge = d => { if (!d) return null; const n = Math.round((new Date(d + "T00:00:00") - new Date(today() + "T00:00:00")) / 864e5);
  return n < 0 ? ["Deadline passed", "bad"] : n <= 7 ? [n === 0 ? "Due today" : `Due in ${n}d`, "warn"] : null; };
const SECTIONS = {
  hackathons: Section({
    key: "hackathons", route: "hackathons", eyebrow: "Compete & build", title: "Hackathons", singular: "Hackathon", icon: "trophy",
    blurb: "Track the hackathons you want to join, with deadlines, links and posters.",
    emptyTitle: "No hackathons yet", emptyText: "Add the first hackathon you are interested in. Include the registration link and deadline so you never miss one.",
    catField: "status", catLabel: "Status", cats: ["Upcoming", "Registered", "Participated", "Won", "Missed"], cover: "poster", descField: "description", titleField: "name",
    titleOf: i => i.name, subOf: i => i.organizer, sort: (a, b) => (a.eventDate || "9").localeCompare(b.eventDate || "9"),
    badges: i => [[i.status, i.status === "Won" ? "ok" : i.status === "Missed" ? "bad" : ""], [i.mode], i.status === "Upcoming" || i.status === "Registered" ? dueBadge(i.deadline) : null],
    metaOf: i => [i.eventDate && "Event: " + fmtDate(i.eventDate), i.deadline && "Register by: " + fmtDate(i.deadline)],
    links: [{ l: "Open Registration", f: "regLink", icon: "link" }],
    fields: [
      { k: "name", l: "Hackathon name", t: "text", req: 1, full: 1 }, { k: "organizer", l: "Organizer", t: "text", req: 1 },
      { k: "mode", l: "Mode", t: "select", opts: ["Online", "Offline", "Hybrid"], def: "Online" },
      { k: "eventDate", l: "Event date", t: "date", req: 1 }, { k: "deadline", l: "Registration deadline", t: "date" },
      { k: "status", l: "Status", t: "cat", req: 1 }, { k: "regLink", l: "Registration link", t: "url", ph: "https://" },
      { k: "description", l: "Description", t: "textarea" }, { k: "poster", l: "Poster / image", t: "image" }],
    validate: d => d.deadline && d.eventDate && d.deadline > d.eventDate ? ["deadline", "The registration deadline cannot be after the event date."] : null
  }),
  projects: Section({
    key: "projects", route: "projects", eyebrow: "Build & showcase", title: "Projects", singular: "Project", icon: "folder",
    blurb: "Everything you have built, academic or personal, in one gallery.",
    emptyTitle: "No projects yet", emptyText: "Add your first project with a description, technologies, repository and live demo links.",
    catField: "category", catLabel: "Category", cats: ["Academic", "Personal", "Web", "Data Science", "Cloud Computing", "AI / ML", "Mobile"], cover: "image", descField: "description", titleField: "title",
    titleOf: i => i.title, subOf: i => (i.tech || []).join(" · "),
    badges: i => [[i.category], [i.status, i.status === "Completed" ? "ok" : i.status === "On hold" ? "warn" : ""]],
    links: [{ l: "GitHub", f: "github", icon: "github" }, { l: "Live Demo", f: "demo", icon: "link" }],
    fields: [
      { k: "title", l: "Project title", t: "text", req: 1, full: 1 }, { k: "category", l: "Project category", t: "cat", req: 1 },
      { k: "status", l: "Project status", t: "select", opts: ["Planned", "In progress", "Completed", "On hold"], def: "In progress" },
      { k: "tech", l: "Technologies used (comma separated)", t: "tags", full: 1, ph: "e.g. Python, React, MongoDB" },
      { k: "github", l: "GitHub repository link", t: "url", ph: "https://github.com/GeethaNandini13/" }, { k: "demo", l: "Live demo link", t: "url", ph: "https://" },
      { k: "description", l: "Project description", t: "textarea" }, { k: "image", l: "Project image", t: "image" },
      { k: "docs", l: "Project documents", t: "files", hint: "Reports, slides, PDFs" }]
  }),
  handson: Section({
    key: "handson", route: "hands-on", eyebrow: "SkillLearn", title: "Hands-On", singular: "Activity", icon: "bolt", group: true, progress: true, tasks: "tasks",
    blurb: "Practical learning activities grouped by skill, with practice tasks and saved progress.",
    emptyTitle: "No hands-on activities yet", emptyText: "Add an activity such as a tutorial, lab or practice set. Break it into practice tasks and tick them off as you learn.",
    catField: "skill", catLabel: "Skill", cats: ["Python", "Java", "C / C++", "Web Development", "Data Science", "Cloud Computing", "Machine Learning", "Databases", "DevOps", "Tools"], descField: "description", titleField: "title",
    titleOf: i => i.title, subOf: i => i.skill,
    badges: i => [[i.status, i.status === "Completed" ? "ok" : i.status === "In progress" ? "warn" : ""]],
    metaOf: i => { const t = (i.tasks || "").split("\n").filter(x => x.trim()).length; return [t && `${(i.done || []).filter(Boolean).length}/${t} tasks done`]; },
    links: [{ l: "Tutorial", f: "tutorial", icon: "link" }, { l: "GitHub", f: "github", icon: "github" }],
    fields: [
      { k: "title", l: "Activity title", t: "text", req: 1, full: 1 }, { k: "skill", l: "Skill or technology", t: "cat", req: 1 },
      { k: "status", l: "Completion status", t: "select", opts: ["Not started", "In progress", "Completed"], def: "Not started" },
      { k: "description", l: "Description", t: "textarea" }, { k: "resources", l: "Learning resources", t: "textarea", ph: "Books, videos, docs…" },
      { k: "tutorial", l: "Tutorial link", t: "url", ph: "https://" }, { k: "github", l: "GitHub link", t: "url", ph: "https://github.com/GeethaNandini13/" },
      { k: "tasks", l: "Practice tasks (one per line)", t: "textarea", ph: "Install the tools\nBuild the first example" },
      { k: "pdfs", l: "Supporting PDFs", t: "files", accept: "application/pdf,.pdf", hint: "PDF files" }]
  }),
  certificates: Section({
    key: "certificates", route: "certificates", eyebrow: "SkillLearn", title: "Certificates", singular: "Certificate", icon: "award",
    blurb: "Your certificate gallery. Upload the PDF or image and keep it available offline.",
    emptyTitle: "No certificates yet", emptyText: "Upload your first certificate as a PDF or an image. Add the issuer and a verification link if there is one.",
    catField: "category", catLabel: "Type", cats: ["Course", "Workshop", "Internship", "Competition", "Achievement", "Other"], cover: "image", coverInView: true, descField: "description", titleField: "title",
    titleOf: i => i.title, subOf: i => i.issuer, metaOf: i => [i.issueDate && "Issued " + fmtDate(i.issueDate)], badges: i => [[i.category]],
    links: [{ l: "Verify", f: "verify", icon: "check" }],
    quick: [{ l: "Certificate", a: "view", fields: ["pdf", "image"] }, { l: "", a: "download", fields: ["pdf", "image"] }],
    fields: [
      { k: "title", l: "Certificate title", t: "text", req: 1, full: 1 }, { k: "issuer", l: "Issuing organization", t: "text", req: 1 },
      { k: "issueDate", l: "Issue date", t: "date" }, { k: "category", l: "Type", t: "cat", req: 1 }, { k: "verify", l: "Verification link", t: "url", ph: "https://" },
      { k: "description", l: "Description", t: "textarea" },
      { k: "image", l: "Certificate image", t: "image" }, { k: "pdf", l: "Certificate PDF", t: "files", accept: "application/pdf,.pdf", hint: "PDF" }]
  }),
  career: Section({
    key: "career", route: "career", eyebrow: "Plan your future", title: "Career", singular: "Entry", icon: "briefcase",
    blurb: "Opportunities, preparation material, resumes and notes, organised by category.",
    emptyTitle: "Nothing here yet", emptyText: "Add an internship or job you are tracking, a resume version, interview questions or any career resource.",
    catField: "category", catLabel: "Category", cats: ["Internships", "Job Opportunities", "Placement Preparation", "Resume", "Interview Preparation", "Technical Skills", "HR Questions", "Career Resources"], descField: "notes", titleField: "title",
    titleOf: i => i.title, subOf: i => i.company, badges: i => [[i.category], dueBadge(i.deadline)],
    metaOf: i => [i.deadline && "Deadline: " + fmtDate(i.deadline), i.eligibility && "Eligibility: " + i.eligibility.split("\n")[0].slice(0, 60)],
    links: [{ l: "Open Link", f: "link", icon: "link" }],
    fields: [
      { k: "title", l: "Title", t: "text", req: 1, full: 1 }, { k: "category", l: "Category", t: "cat", req: 1 }, { k: "company", l: "Company / organization", t: "text" },
      { k: "link", l: "Application or resource link", t: "url", ph: "https://" }, { k: "deadline", l: "Deadline", t: "date" },
      { k: "eligibility", l: "Eligibility details", t: "textarea" }, { k: "notes", l: "Notes", t: "textarea" },
      { k: "files", l: "Resume & preparation files", t: "files", hint: "Resume, question banks, notes" }]
  })
};
