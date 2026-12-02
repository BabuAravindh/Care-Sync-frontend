import { NavLink } from 'react-router-dom';
import Icon from '../components/Icon';

export default function AppSidebar({ links, open, onClose }) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-text/30 backdrop-blur-sm md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-canvas pt-20 pb-6 transition-transform md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">Navigation</span>
        </div>
        <nav className="flex flex-col gap-1 px-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-all ${
                  isActive ? 'bg-brand text-white shadow-sm' : 'text-text-muted hover:bg-surface-muted hover:text-brand'
                }`
              }
            >
              <Icon name={link.icon} size="20px" />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
