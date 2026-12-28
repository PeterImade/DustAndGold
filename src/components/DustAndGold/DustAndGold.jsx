import React, { useState, useEffect, useRef, useCallback } from "react";
import { Mail, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import "./DustAndGold.css";
import otitoPhoto from "../../assets/otito.jpg"; // swap in your actual filename/extension

// Book mockups. Place the six files in src/assets/book/ (adjust the path if needed).
import book1 from "../../assets/book/OBDG001.jpg";
import book2 from "../../assets/book/OBDG002.jpg";
import book3 from "../../assets/book/OBDG003.jpg";
import book4 from "../../assets/book/OBDG004.jpg";
import book5 from "../../assets/book/OBDG005.jpg";
import book6 from "../../assets/book/OBDG006.jpg";

// Each image appears exactly once.
const BOOK_SLIDES = [
  { src: book2, alt: "On Becoming: Dust & Gold hardcover floating at an angle" },
  { src: book1,  alt: "On Becoming: Dust & Gold standing upright, showing the spine" },
  { src: book4, alt: "Front cover and back cover of the book side by side" },
  { src: book3, alt: "Two copies of the book stacked, one face up and one face down" },
  { src: book5, alt: "Front and back covers laid flat at an angle" },
  { src: book6, alt: "The book lying flat, showing the title on the spine" },
];

function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, visible];
}

function Reveal({ children, className = "", delay = 0 }) {
  const [ref, visible] = useReveal();
  return (
    <div
      ref={ref}
      className={`dg-reveal ${visible ? "in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}s` }}
    >
      {children}
    </div>
  );
}

function EmailForm({ dark = false, placement = "hero" }) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState(""); // honeypot, left empty by real users
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [message, setMessage] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (status === "loading" || !email.includes("@")) return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), company, placement }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");

      setMessage(
        data.pending
          ? "Almost there — check your inbox to confirm your email."
          : "You're on the list — thank you."
      );
      setStatus("success");
    } catch (err) {
      setMessage(err.message || "Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  if (status === "success") {
    return <p className="dg-confirm">{message}</p>;
  }

  return (
    <>
      <form onSubmit={submit} className={`dg-email-form ${dark ? "on-dark" : ""}`}>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          aria-label="Email address"
          disabled={status === "loading"}
        />
        <input
          type="text"
          name="company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="dg-hp"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
        <button type="submit" disabled={status === "loading"}>
          {status === "loading" ? "Joining…" : "I want to read it"}
        </button>
      </form>
      {status === "error" && (
        <p className={`dg-form-error ${dark ? "on-dark" : ""}`} role="alert">
          {message}
        </p>
      )}
    </>
  );
}

function BookCarousel() {
  const count = BOOK_SLIDES.length;
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const dx = useRef(0);
  const moved = useRef(false);

  const go = useCallback((i) => setIndex(((i % count) + count) % count), [count]);

  // Autoplay: pauses on hover/drag and for people who prefer reduced motion.
  useEffect(() => {
    if (dragging || hovered) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), 5000);
    return () => clearInterval(t);
  }, [dragging, hovered, count]);

  const onDown = (e) => {
    startX.current = e.clientX;
    dx.current = 0;
    moved.current = false;
    setDragging(true);
  };
  const onMove = (e) => {
    if (!dragging) return;
    dx.current = e.clientX - startX.current;
    if (Math.abs(dx.current) > 8) moved.current = true;
  };
  const onUp = () => {
    if (!dragging) return;
    if (dx.current < -50) go(index + 1);
    else if (dx.current > 50) go(index - 1);
    setDragging(false);
  };

  const onKey = (e) => {
    if (e.key === "ArrowRight") go(index + 1);
    if (e.key === "ArrowLeft") go(index - 1);
  };

  // Shortest circular distance from the active slide: ..., -2, -1, 0, 1, 2, ...
  const offsetOf = (i) => {
    let d = (i - index) % count;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  return (
    <div
      className="dg-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Book images"
      tabIndex={0}
      onKeyDown={onKey}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        className="dg-carousel-stage"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={onUp}
      >
        {BOOK_SLIDES.map((s, i) => {
          const d = offsetOf(i);
          const pos = d === 0 ? "is-active" : d === -1 ? "is-prev" : d === 1 ? "is-next" : d < 0 ? "is-far-prev" : "is-far-next";
          return (
            <div
              key={s.src}
              className={`dg-carousel-slide ${pos}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={d !== 0}
              onClick={() => {
                if (d !== 0 && !moved.current) go(i);
              }}
            >
              <img src={s.src} alt={s.alt} draggable={false} loading={i < 2 ? "eager" : "lazy"} />
            </div>
          );
        })}

        <button type="button" className="dg-carousel-arrow prev" onClick={() => go(index - 1)} aria-label="Previous image">
          <ChevronLeft size={18} />
        </button>
        <button type="button" className="dg-carousel-arrow next" onClick={() => go(index + 1)} aria-label="Next image">
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="dg-carousel-bar">
        <div className="dg-carousel-dots">
          {BOOK_SLIDES.map((s, i) => (
            <button
              key={s.src}
              type="button"
              className={`dg-carousel-dot ${i === index ? "active" : ""}`}
              onClick={() => go(i)}
              aria-label={`Show image ${i + 1}: ${s.alt}`}
              aria-current={i === index}
            />
          ))}
        </div>
        <p className="dg-carousel-count">
          {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </p>
      </div>
    </div>
  );
}

function Timeline() {
  const items = [
    { n: "01", title: "First access to the book", desc: "Be the very first to read On Becoming before public release." },
    { n: "02", title: "Exclusive excerpts before publication", desc: "Chapters and passages shared only with early readers." },
    { n: "03", title: "Behind-the-scenes updates", desc: "Notes from the writing process, straight from Otito." },
    { n: "04", title: "Early access to first pre-orders", desc: "Reserve your copy before the general waitlist opens." },
  ];
  return (
    <div>
      {items.map((item, i) => (
        <Reveal key={item.n} delay={i * 0.08}>
          <div className="dg-timeline-item">
            <span className="dg-timeline-num">{item.n}</span>
            <div>
              <p className="dg-timeline-title">{item.title}</p>
              <p className="dg-timeline-desc">{item.desc}</p>
            </div>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

const NAV_LINKS = [
  { label: "The Book", href: "#book" },
  { label: "About the Author", href: "#author" },
  { label: "Join the Waitlist", href: "#waitlist" },
];

// Fixed nav overlaps the top of whatever we scroll to, so offset by its
// rendered height rather than a hardcoded number (it differs mobile vs desktop).
function scrollToSection(e, href, closeMenu) {
  e.preventDefault();
  const target = document.querySelector(href);
  if (!target) return;
  const navEl = document.querySelector(".dg-nav");
  const offset = (navEl ? navEl.offsetHeight : 0) + 12;
  const top = target.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top, behavior: "smooth" });
  if (closeMenu) closeMenu();
}

export default function DustAndGold() {
  const [navSolid, setNavSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroIn, setHeroIn] = useState(false);

  useEffect(() => {
    const onScroll = () => setNavSolid(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setHeroIn(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <div className="dg">
      {/* NAV */}
      <nav className={`dg-nav ${navSolid ? "solid" : ""}`}>
        <span className="dg-logo">DUST &amp; GOLD</span>

        <div className="dg-nav-links">
          {NAV_LINKS.map(({ label, href }) => (
            <a key={label} href={href} onClick={(e) => scrollToSection(e, href)}>
              {label}
            </a>
          ))}
        </div>

        <button
          className={`dg-burger ${menuOpen ? "open" : ""}`}
          onClick={() => setMenuOpen((v) => !v)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
        >
          <span />
          <span />
          <span />
        </button>
      </nav>

      <div className={`dg-mobile-menu ${menuOpen ? "open" : ""}`}>
        {NAV_LINKS.map(({ label, href }) => (
          <a key={label} href={href} onClick={(e) => scrollToSection(e, href, () => setMenuOpen(false))}>
            {label}
          </a>
        ))}
      </div>

      {/* HERO */}
      <header className="dg-hero">
        <div className={`dg-hero-copy ${heroIn ? "in" : ""}`}>
          <p className="dg-kicker">A literary memoir by Otito Nosike</p>
          <h1 className="dg-h1">
            On Becoming:
            <br />
            <em>Dust &amp; Gold</em>
          </h1>
          <p className="dg-lede">
            Somewhere between what breaks us and what we become, there is a story worth telling.
          </p>

          <div className="dg-form-card">
            <p className="label">Join the first readers</p>
            <p className="desc">
              Be among the first to know when <strong>On Becoming: Dust &amp; Gold</strong> is
              available, receive
              exclusive excerpts and updates from the journey, and get early access to the first
              edition.
            </p>
            <EmailForm placement="hero" />
            <p className="dg-microcopy">No spam. Ever. Unsubscribe anytime.</p>
          </div>
        </div>

        <div className={`dg-hero-art ${heroIn ? "in" : ""}`}>
          <BookCarousel />
        </div>
      </header>

      {/* ABOUT THE BOOK */}
      <section className="dg-section" id="book">
        <div className="dg-inner dg-single">
          <Reveal>
            <p className="dg-eyebrow">About the book</p>
            <h2 className="dg-h2">On Becoming: Dust &amp; Gold</h2>
            <p className="dg-body">
              is a literary memoir about the lifelong work of becoming human in a world that often
              wounds us before we understand ourselves.
            </p>
            <p className="dg-body">
              Moving between autobiography, philosophy, psychology, history, theology, literature,
              and cultural criticism, Otito Nosike explores the invisible forces that shape
              identity: love and abandonment, hope and disappointment, suffering and resilience,
              family, memory, faith, shame, power, and the stories we inherit long before we learn
              to question them.
            </p>
            <p className="dg-quote-line">It is a journey through dust and toward gold.</p>
            <a href="/synopsis.html" className="dg-link">
              Read the full synopsis <ArrowRight size={13} />
            </a>
          </Reveal>
        </div>
      </section>

      {/* ABOUT AUTHOR */}
      <section className="dg-section dg-panel" id="author">
        <div className="dg-inner dg-grid-2">
          <Reveal>
            <div className="dg-portrait">
              <img src={otitoPhoto} alt="Otito Nosike" className="dg-portrait-img" />
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="dg-eyebrow">About Otito Nosike</p>
            <h2 className="dg-h2">
              A writer who explores philosophy, religion, and the human condition
            </h2>
            <p className="dg-body">
              Otito Nosike grew up in Lagos, Nigeria, where a lifelong fascination with literature
              first took root.
            </p>
            <p className="dg-body">
              He is the founder of <strong>Zeya</strong>, a writing startup committed to helping
              people write with greater depth and authenticity, and the creator of{" "}
              <strong>The Writing Forge</strong>, an online writing mentorship programme.
            </p>
            <p className="dg-body">
              <strong>On Becoming: Dust &amp; Gold</strong> is his first book.
            </p>
            <a href="/author.html" className="dg-link">
              Read more about the author <ArrowRight size={13} />
            </a>
          </Reveal>
        </div>
      </section>

      {/* THREE COLUMN */}
      <section className="dg-section dg-panel">
        <div className="dg-inner dg-grid-3">
          <Reveal>
            <p className="dg-eyebrow">Join before the book arrives</p>
            <Timeline />
          </Reveal>

          <Reveal delay={0.1}>
            <p className="dg-eyebrow">A few pages from the book</p>
            <p className="dg-mark">&ldquo;</p>
            <p className="dg-excerpt">
              To be alive and not yearn for something is to be dead. We are creatures of longing.
              Longing in the evidence that we understand, even if vaguely, that there is more than
              what we currently see and have.
            </p>
            <a href="#" className="dg-link">
              More excerpts coming soon
            </a>
          </Reveal>

          <Reveal delay={0.2}>
            <div className="dg-card">
              <Mail size={20} color="#b8923d" />
              <p className="dg-eyebrow">Be part of the journey</p>
              <p className="dg-body">
                Join a growing community of readers who believe in stories that speak to the soul
                and questions that matter.
              </p>
              <p className="dg-quote-line">The story is becoming. Be the first to read it.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="dg-cta dg-panel" id="waitlist">
        <Reveal>
          <h2 className="dg-h2">The story is becoming. Don't miss the beginning.</h2>
          <div className="dg-cta-form-wrap">
            <EmailForm dark placement="footer-cta" />
          </div>
          <p className="dg-microcopy on-dark">No spam. Ever. Unsubscribe anytime.</p>
        </Reveal>
      </section>

      {/* FOOTER */}
      <footer className="dg-footer dg-panel">
        <p>© 2026 Otito Nosike. All rights reserved.</p>
      </footer>
    </div>
  );
}