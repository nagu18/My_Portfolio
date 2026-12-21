import { FaGithub, FaLinkedinIn } from "react-icons/fa6";
import { MdArrowOutward, MdCopyright, MdMailOutline, MdPrint } from "react-icons/md";
import "./styles/Contact.css";

const Contact = () => (
  <section className="contact-section section-container" id="contact" aria-labelledby="contact-title">
    <div className="contact-heading">
      <span className="contact-kicker">Get in touch</span>
      <h2 id="contact-title">Contact</h2>
      <p>For professional opportunities, collaborations or a quick hello.</p>
    </div>

    <div className="contact-grid">
      <div className="contact-email-panel">
        <span className="contact-label">Personal email</span>
        <a className="contact-email" href="mailto:kondanagendher8@gmail.com">
          <MdMailOutline aria-hidden="true" />
          <span>kondanagendher8@gmail.com</span>
          <MdArrowOutward className="contact-arrow" aria-hidden="true" />
        </a>
      </div>

      <div className="contact-social-panel">
        <span className="contact-label">Social platforms</span>
        <a
          href="https://www.linkedin.com/in/konda-nagendar-82a57b26a"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaLinkedinIn aria-hidden="true" /> LinkedIn <MdArrowOutward className="contact-arrow" aria-hidden="true" />
        </a>
        <a
          href="https://github.com/nagu18"
          target="_blank"
          rel="noopener noreferrer"
        >
          <FaGithub aria-hidden="true" /> GitHub <MdArrowOutward className="contact-arrow" aria-hidden="true" />
        </a>
      </div>
    </div>

    <footer className="contact-footer">
      <span>Cybersecurity Portfolio by <strong>Konda Nagendar</strong></span>
      <a className="contact-print" href="/cv.html?print=1" target="_blank" rel="noopener noreferrer">
        <MdPrint aria-hidden="true" /> Print CV
      </a>
      <span><MdCopyright aria-hidden="true" /> {new Date().getFullYear()}</span>
    </footer>
  </section>
);

export default Contact;
