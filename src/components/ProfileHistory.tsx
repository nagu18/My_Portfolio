import "./styles/ProfileHistory.css";

const experience = [
  {
    role: "Security Operations Center Analyst",
    organization: "Tata Consultancy Services",
    dates: "Jul 2026 – Present",
    detail: "Full-time · Hyderabad, India · Hybrid",
  },
  {
    role: "Bug Bounty Hunter",
    organization: "HackerOne",
    dates: "Jan 2026 – Present",
    detail: "Freelance · Remote",
  },
  {
    role: "Bug Bounty Hunter",
    organization: "Bugcrowd",
    dates: "Jan 2026 – Present",
    detail: "Freelance · Remote",
  },
];

const education = [
  {
    role: "B.Tech, Computer Science",
    organization: "Lovely Professional University",
    dates: "Jan 2023 – Jul 2026",
    detail: "Grade 7.4",
  },
  {
    role: "Diploma, Electrical and Electronics Engineering",
    organization: "Siddhartha Institute of Technology and Sciences",
    dates: "Jan 2020 – Apr 2023",
    detail: "Grade 7.22",
  },
  {
    role: "Secondary School Certificate",
    organization: "Rockwoods High School",
    dates: "Jan 2011 – Jun 2020",
    detail: "General Studies · Grade 9.0",
  },
];

const ProfileHistory = () => (
  <section className="profile-history" aria-label="Experience and education">
    {[
      { title: "Experience", entries: experience },
      { title: "Education", entries: education },
    ].map(({ title, entries }) => (
      <div className="profile-history-group" key={title}>
        <h2>{title}</h2>
        <div className="profile-history-list">
          {entries.map((entry) => (
            <article className="profile-history-entry" key={entry.organization}>
              <div>
                <h3>{entry.role}</h3>
                <p>{entry.organization}</p>
              </div>
              <div className="profile-history-meta">
                <span>{entry.dates}</span>
                <span>{entry.detail}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    ))}
  </section>
);

export default ProfileHistory;
