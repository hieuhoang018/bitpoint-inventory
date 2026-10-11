type Prop = {
    title: string;
    href: string;
}

const navProps: Prop[] = [
    { title: 'All items', href: '/items' },
    { title: 'Warehouses', href: '/warehouses' },
    { title: 'Shelf explorer', href: '/orders' },
]

type SideBarProps = {
    currentPath: string;
    onNavigate: (href: string) => void;
}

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
                            console.log(`Sidebar: ${prop.href}`);
                        }}
                        className={currentPath === prop.href ? 'nav-active' : 'nav-item'}
                    >
                        {prop.title}
                    </a>
                ))}

            </nav>
        </div>
    );
};

export default SidebarNav;