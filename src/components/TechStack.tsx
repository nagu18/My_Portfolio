import { CyberArsenalGrid } from "./CyberArsenalGrid";
import "./styles/TechStack.css";

const TechStack = () => (
  <section className="techstack" id="techstack" aria-labelledby="techstack-title">
    <div className="techstack-heading">
      <div className="techstack-kicker">Security tooling</div>
      <h2 id="techstack-title">Cyber <span>Techstack</span></h2>
      <p className="techstack-subtitle">
        Security operations, identity, web security and systems
      </p>
    </div>
    <CyberArsenalGrid />
  </section>
);

export default TechStack;
