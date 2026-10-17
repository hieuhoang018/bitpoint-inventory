import type { SidebarNavProps } from './shell';
import '../styles/SidebarNav.css';

type Prop = {
    icon: string;
    title: string;
    href: string;
};

const navProps: Prop[] = [
    { icon: '▦', title: 'All items', href: '/items' },
    { icon: '⌂', title: 'Warehouses', href: '/warehouses' },
<<<<<<< HEAD
    { icon: '▤', title: 'Shelf explorer', href: '/shelves' },
=======
>>>>>>> frontend-phase-0
];

function SidebarNav({ currentPath, onNavigate }: SidebarNavProps) {
    return (
        <div className="sidebar-div">
            <nav aria-label="Main navigation" className="sidebar-nav">
                {navProps.map((prop) => (
                    <a
                        key={prop.href}
                        href={prop.href}
                        onClick={(e) => {
                            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
                            e.preventDefault();
                            onNavigate(prop.href);
                        }}
                        className={`sidebar-nav__link ${currentPath === prop.href ? 'nav-active' : 'nav-item'}`}
                        aria-current={currentPath === prop.href ? 'page' : undefined}
                    >
                        <span className="nav-icon" aria-hidden="true">{prop.icon}</span>
                        <span className="nav-title">{prop.title}</span>
                    </a>
                ))}

            </nav>
        </div>
    );
};

export default SidebarNav;
