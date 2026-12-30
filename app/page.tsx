import { ContactLinks } from "@/components/ContactLinks";
import { Chomper } from "@/components/Chomper";
import { Photo } from "@/components/Fill";
import { Moments } from "@/components/Moments";
import { PaidOrder } from "@/components/PaidOrder";
import { Pipeline } from "@/components/Pipeline";
import { ProjectWork } from "@/components/ProjectWork";
import { Scene } from "@/components/Scene";
import { SectionNav } from "@/components/SectionNav";
import { ABOUT, CONTACT, INTRO, MAIN_PROJECT, OTHER_PROJECTS, PHOTO, PIPELINE, STORY, TUISWYS, UNDER_THE_HOOD, WORK } from "@/lib/data";

/** Each data-shape section is one stop on the scroll, and one shape in lib/formations.ts. */
export default function HomePage() {
  return (
    <>
      <Scene />
      <SectionNav />
      <main id="content" tabIndex={-1}>
        <section className="stop" data-shape="chomper" id="intro">
          <div className="panel">
            <div className="me">
              <Photo photo={PHOTO} />
              <h1>{INTRO.name}</h1>
            </div>
            <p className="lead"><strong>{INTRO.role}</strong></p>
            <p className="after">{INTRO.lead}</p>
            <ContactLinks show={["github", "linkedin"]} />
          </div>
          <Chomper />
        </section>

        <section className="stop stop--right" data-shape="sorter" id="before-code">
          <div className="panel">
            <h2>{STORY.title}</h2>
            <p className="lead">{STORY.text}</p>
            <Moments moments={STORY.moments} />
          </div>
        </section>

        <section className="stop" data-shape="landscape">
          <div className="work" id="work" data-dims>
            <div className="panel panel--intro">
              <h2>{WORK.role}</h2>
              <p className="small">{WORK.period}</p>
            </div>
            <div className="panel panel--main"><ProjectWork project={MAIN_PROJECT} /></div>
          </div>
        </section>

        <section className="stop" data-shape="pipeline" id="events">
          <div className="panel">
            <h3 className="big">{PIPELINE.title}</h3>
            <Pipeline />
          </div>
        </section>

        <section className="stop" data-shape="landscape" id="projects">
          <div className="work" data-dims>
            {OTHER_PROJECTS.map((project) => <div className="panel" key={project.title}><ProjectWork project={project} /></div>)}
          </div>
        </section>

        <section className="stop stop--right" data-shape="book" id="tuiswys">
          <div className="panel">
            <h2>{TUISWYS.title}</h2>
            <p className="lead">{TUISWYS.summary}</p>
            <p className="small">{TUISWYS.tech}</p>
            <div className="row"><a className="btn" href={TUISWYS.url}>Visit Tuiswys</a></div>
          </div>
        </section>

        <section className="stop" data-shape="system" id="under-the-hood">
          <div className="panel">
            <h2>{UNDER_THE_HOOD.title}</h2>
            <p className="lead">{UNDER_THE_HOOD.text}</p>
            <PaidOrder />
          </div>
        </section>

        <section className="stop" data-shape="landscape" id="about">
          <div className="work" data-dims>
            <div className="panel panel--wide"><h2>{ABOUT.title}</h2><Moments moments={ABOUT.moments} /></div>
          </div>
        </section>

        <section className="stop stop--right" data-shape="envelope" id="contact">
          <div className="panel">
            <h2>Get in touch</h2>
            <p className="lead">{CONTACT.email}</p>
            <ContactLinks show={["github", "linkedin"]} />
          </div>
        </section>
      </main>
    </>
  );
}
