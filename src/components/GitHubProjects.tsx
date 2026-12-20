import "./styles/ProfileHistory.css";

const projects = [
  {
    name: "ScropIDS",
    description: "An intrusion detection platform with endpoint agents, a Django API, alert processing and a React dashboard starter.",
  },
  {
    name: "DevOps",
    description: "A deployment and automation portfolio covering Docker, Kubernetes, Terraform, CI/CD and Linux.",
  },
  {
    name: "Shell-Scripting",
    description: "Shell scripting practice with documented examples, utilities and automation exercises.",
  },
  {
    name: "C",
    description: "A collection of C programming exercises and learning materials.",
  },
];

const GitHubProjects = () => (
  <section className="github-projects" aria-labelledby="github-projects-heading">
    <h2 id="github-projects-heading">Selected GitHub Projects</h2>
    <div className="github-projects-grid">
      {projects.map((project) => (
        <article className="github-project-card" key={project.name}>
          <h3>{project.name}</h3>
          <p>{project.description}</p>
          <a href={`https://github.com/nagu18/${project.name}`} target="_blank" rel="noopener noreferrer">
            View repository ↗
          </a>
        </article>
      ))}
    </div>
  </section>
);

export default GitHubProjects;
