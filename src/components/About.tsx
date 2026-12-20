import "./styles/About.css";

const About = () => {
  return (
    <section className="about-section" id="about" aria-labelledby="about-heading">
      <div className="about-me">
        <h3 className="title" id="about-heading">About Me</h3>
        <p className="para about-lead">
          I'm Konda Nagendar, a Security Operations Center Analyst at Tata
          Consultancy Services.
        </p>
        <p>
          I use Microsoft Sentinel and Defender XDR to hunt threats, investigate
          alerts and escalate incidents. My work also includes hardening systems
          and maintaining security across on-premises Active Directory, cloud
          environments and IoT devices.
        </p>
        <p>
          I'm Microsoft certified in Security Operations, Identity and Access
          Administration, and Security, Compliance and Identity Fundamentals
          (SC-200, SC-300 and SC-900). I also work independently as a bug bounty
          hunter on HackerOne and Bugcrowd, with a focus on web application
          security and vulnerability assessment.
        </p>
        <div className="about-links">
          <a href="https://www.linkedin.com/in/konda-nagendar-82a57b26a/" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          <a href="https://github.com/nagu18" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
        </div>
      </div>
    </section>
  );
};

export default About;
