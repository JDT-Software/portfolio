export function Header() {
  return (
    <header>
      <nav className="site-nav" aria-label="Main">
        {/* A plain link: this is a one-page site, so "home" is the top of it. */}
        <a href="#content" className="site-nav__name">Jacques du Toit</a>
        <div className="site-nav__links">
          <a href="#work">View work</a>
          <a href="#contact">Get in touch</a>
        </div>
      </nav>
    </header>
  );
}
