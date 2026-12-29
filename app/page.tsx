import { ContactLinks } from "@/components/ContactLinks";
import { Pipeline } from "@/components/Pipeline";
import { Scene } from "@/components/Scene";
import { CONTACT, JOB, TUISWYS } from "@/lib/data";

/** Each data-shape section is one stop on the scroll, and one shape in lib/formations.ts. */
export default function HomePage() {
  return (
    <>
      <Scene />
      <main id="content" tabIndex={-1}>
        <section className="stop" data-shape="csharp">
          <div className="panel">
            <h1>C# and .NET backend developer in Cape Town</h1>
            <p className="lead">I build APIs, integrations and the systems behind online shops.</p>
            <ContactLinks show={["cv", "github"]} />
          </div>
        </section>

        <section className="stop stop--right" data-shape="screen" id="work">
          <div className="panel">
            <h2>{TUISWYS.title}</h2>
            <p className="lead">{TUISWYS.summary}</p>
            <p className="small">{TUISWYS.tech}</p>
            <div className="row"><a className="btn" href={TUISWYS.url}>Visit Tuiswys</a></div>
          </div>
        </section>

        <section className="stop" data-shape="system">
          <div className="panel">
            <h2>Every order counts once</h2>
            <p className="lead">
              The Tuiswys API confirms each payment with the provider, ignores repeat messages, and saves the order, the
              downloads and the email together.
            </p>
          </div>
        </section>

        <section className="stop stop--right" data-shape="landscape">
          <div className="panel">
            <h2>Background</h2>
            <p className="lead"><strong>{JOB.title}</strong></p>
            <p className="small">{JOB.period}</p>
            <p className="after">{JOB.detail}</p>
          </div>
        </section>

        <section className="stop" data-shape="sorting">
          <div className="panel">
            <h2>Follow the parcel</h2>
            <p className="lead">
              A simplified model of an integration I work on, with made-up data. Each parcel is a message from one system
              to another.
            </p>
            <Pipeline />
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
