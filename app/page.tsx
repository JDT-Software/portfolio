import { ContactLinks } from "@/components/ContactLinks";
import { Photo, Quote } from "@/components/Fill";
import { Moments } from "@/components/Moments";
import { Pipeline } from "@/components/Pipeline";
import { ProjectWork } from "@/components/ProjectWork";
import { Scene } from "@/components/Scene";
import { ABOUT, CONTACT, DECISION, INTRO, MAIN_PROJECT, OTHER_PROJECTS, PHOTO, PIPELINE, QUOTES, STORY, TUISWYS, UNDER_THE_HOOD, WORK } from "@/lib/data";

/** Each data-shape section is one stop on the scroll, and one shape in lib/formations.ts. */
export default function HomePage() {
  return (
    <>
      <Scene />
      <main id="content" tabIndex={-1}>
        <section className="stop" data-shape="csharp">
          <div className="panel">
            <Photo photo={PHOTO} />
            <h1>{INTRO.name}</h1>
            <p className="lead"><strong>{INTRO.role}</strong></p>
            <p className="after">{INTRO.lead}</p>
            <ContactLinks show={["cv", "github"]} />
          </div>
        </section>

        <section className="stop stop--right" data-shape="sorter">
          <div className="panel">
            <h2>{STORY.title}</h2>
            <p className="lead">{STORY.text}</p>
            <Moments moments={STORY.moments} />
          </div>
        </section>

        <section className="stop" data-shape="landscape">
          <div className="work" id="work" data-dims>
            <div className="panel panel--intro">
              <h2>{WORK.title}</h2>
              <p className="lead"><strong>{WORK.role}</strong></p>
              <p className="small">{WORK.period}</p>
            </div>
            <div className="panel panel--main"><ProjectWork project={MAIN_PROJECT} /></div>
          </div>
        </section>

        <section className="stop" data-shape="pipeline">
          <div className="panel">
            <h3 className="big">{PIPELINE.title}</h3>
            <p className="lead">{PIPELINE.lead}</p>
            <Pipeline />
          </div>
        </section>

        <section className="stop" data-shape="landscape">
          <div className="work" data-dims>
            {OTHER_PROJECTS.map((project) => <div className="panel" key={project.title}><ProjectWork project={project} /></div>)}
            <div className="panel panel--wide"><Quote quote={QUOTES.work} /></div>
          </div>
        </section>

        <section className="stop stop--right" data-shape="book">
          <div className="panel">
            <h2>{TUISWYS.title}</h2>
            <p className="lead">{TUISWYS.summary}</p>
            <p className="small">{TUISWYS.tech}</p>
            <Quote quote={QUOTES.tuiswys} />
            <div className="row"><a className="btn" href={TUISWYS.url}>Visit Tuiswys</a></div>
          </div>
        </section>

        <section className="stop" data-shape="system">
          <div className="panel">
            <h2>{UNDER_THE_HOOD.title}</h2>
            <p className="lead">{UNDER_THE_HOOD.text}</p>
          </div>
        </section>

        <section className="stop" data-shape="landscape">
          <div className="work" data-dims>
            {[DECISION, ABOUT].map(({ title, moments }) => (
              <div className="panel" key={title}><h2>{title}</h2><Moments moments={moments} /></div>
            ))}
          </div>
        </section>

        <section className="stop stop--right" data-shape="envelope" id="contact">
          <div className="panel">
            <h2>Get in touch</h2>
            <p className="lead">{CONTACT.email}</p>
            <ContactLinks show={["cv", "github", "linkedin"]} />
          </div>
        </section>
      </main>
    </>
  );
}
