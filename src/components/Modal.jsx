export default function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-text/30 backdrop-blur-sm p-4">
      <div className="card w-full max-w-md">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg text-text">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-text-muted hover:text-text"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
