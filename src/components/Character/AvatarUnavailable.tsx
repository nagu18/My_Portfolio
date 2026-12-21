import "./AvatarUnavailable.css";

export default function AvatarUnavailable() {
  return (
    <div className="avatar-unavailable">
      <p role="status">
        The 3D view couldn’t load. Check your connection and enable WebGL or
        graphics acceleration in your browser, then retry.
      </p>
      <button type="button" onClick={() => window.location.reload()}>Retry 3D view</button>
    </div>
  );
}
