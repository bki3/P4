import { NavLink } from 'react-router-dom'
function Navbar() {
    return (
        <header className="site-header">
            <nav className="navbar" aria-label="Main navigation">
                <NavLink className="navbar-brand" to="/">
                    Bi Dev
                </NavLink>

                <ul className="navbar-menu">
                    <li><NavLink to="/" end>Home</NavLink></li>
                    <li><NavLink to="/skills">Skills</NavLink></li>
                    <li><NavLink to="/about">About</NavLink></li>
                    <li><NavLink to="/projects">Projects</NavLink></li>
                    <li><NavLink to="/services">Services</NavLink></li>
                    <li><NavLink to="/contact">Contact</NavLink></li>
                </ul>
            </nav>
        </header>
    )
}

export default Navbar