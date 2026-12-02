export default function Icon({ name, className = '', filled = false, size }) {
  const style = { ...(filled ? { fontVariationSettings: "'FILL' 1" } : {}), ...(size ? { fontSize: size } : {}) };
  return (
    <span aria-hidden="true" className={`material-symbols-outlined ${className}`} style={style}>
      {name}
    </span>
  );
}
