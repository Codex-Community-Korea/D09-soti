import '../../styles/titleLogo.css';

const titleStyles = `
  .track-game div.title-screen:has(.plaza-logo) {
    /* The steps end at 38% of the full, top-aligned 3:2 artwork. */
    --plaza: min(56dvh, max(42dvh, 28vw));
    justify-content: flex-start;
    padding-block: var(--plaza) 1rem;
  }
  .track-game .title-screen:has(.plaza-logo)::after {
    background: radial-gradient(ellipse min(44rem, 85vw) min(18rem, 35vh)
      at 50% calc(var(--plaza) + 5.5rem), #10151bd9, #12171caa 30%, transparent 88%);
  }
  .track-game .title-screen .story-logo.plaza-logo {
    width: auto;
    padding: 0;
    border: none;
    background: none;
    box-shadow: none;
    text-shadow: 0 1px 3px #1b130ec9;
  }
  .track-game .title-screen .plaza-logo h1 {
    margin: 0;
    font: 400 min(11.2vw, 8.8vh, 4.48rem)/1.16 var(--serif);
    color: #f5e7cc;
    text-shadow: inherit;
  }
  .track-game .title-screen .plaza-logo .story-english {
    margin-top: .45em;
    color: #c0a578;
    font-size: clamp(.6rem, 1.4vh, .78rem);
  }
  .track-game div.title-screen .story-logo.plaza-logo + button,
  .track-game div.title-screen .story-logo.plaza-logo + button:is(:hover, :focus-visible) {
    margin-top: clamp(.5rem, 3.5vh, 2.6rem);
    padding: .55em 1.6em;
    background: none;
    border: none;
    outline: none;
    box-shadow: none;
    text-decoration: none;
    color: #f5e7cc;
    text-shadow: 0 1px 3px #15100d;
  }
  .title-screen .plaza-logo + button::before { content: none; }
  .title-screen .plaza-logo + button:is(:hover, :focus-visible)::before,
  .title-screen .plaza-logo + button:is(:hover, :focus-visible)::after {
    content: "";
    position: absolute;
    background: #d6b579;
    clip-path: none;
  }
  .title-screen .plaza-logo + button:is(:hover, :focus-visible)::before {
    left: .48em;
    top: calc(50% - .17em);
    width: .34em;
    height: .34em;
    transform: rotate(45deg);
  }
  .title-screen .plaza-logo + button:is(:hover, :focus-visible)::after {
    inset: auto 1.6em .28em;
    height: 1px;
  }
`;

export default function TitleLogo() {
  return <div className="story-logo plaza-logo">
    <style>{titleStyles}</style>
    <h1>실렌티움</h1>
    <p className="story-english" lang="en">SILENTIUM</p>
  </div>;
}
