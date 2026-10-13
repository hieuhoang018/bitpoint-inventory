import '../styles/SidebarNav.css';

type Prop = {
    icon: string;
    title: string;
    href: string;
};

const navProps: Prop[] = [
    { icon: '▦', title: 'All items', href: '/items' },
    { icon: '⌂', title: 'Warehouses', href: '/warehouses' },
    { icon: '▤', title: 'Shelf explorer', href: '/orders' },
];

type SideBarProps = {
    currentPath: string;
    onNavigate: (href: string) => void;
};

function SidebarNav({ currentPath, onNavigate }: SideBarProps) {
    return (
        <div className="sidebar-div">
            <nav className="sidebar-nav">
                {navProps.map((prop) => (
                    <a
                        key={prop.href}
                        href={prop.href}
                        onClick={(e) => {
                            e.preventDefault();
                            onNavigate(prop.href);
                        }}
                        className={currentPath === prop.href ? 'nav-active' : 'nav-item'}
                    >
                        <span className="nav-icon">{prop.icon}</span>
                        <span className="nav-title">{prop.title}</span>
                    </a>
                ))}

            </nav>
        </div>
    );
};

export default SidebarNav;