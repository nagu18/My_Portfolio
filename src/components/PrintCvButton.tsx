import { useId, useRef } from "react";
import { MdPrint } from "react-icons/md";
import "./styles/PrintCvButton.css";

const PrintCvButton = ({ className }: { className: string }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button type="button" className={className} onClick={() => dialog.current?.showModal()}>
        Print CV <MdPrint aria-hidden="true" />
      </button>
      <dialog ref={dialog} className="cv-notice" aria-labelledby={titleId}>
        <h2 id={titleId}>Coming soon</h2>
        <p>The CV will be updated soon.</p>
        <form method="dialog">
          <button type="submit">Close</button>
        </form>
      </dialog>
    </>
  );
};

export default PrintCvButton;
