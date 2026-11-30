"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";

type Experience = {
  name: string;
  url: string;
  logo: string;
  brand: string;
  // How much of the tile the mark fills; wide or round marks need more.
  logoSize?: string;
  description: string;
  tags: string[];
};

const brandStyle = (project: Experience) =>
  ({ "--brand": project.brand, "--logo-size": project.logoSize }) as CSSProperties;

// The teams as a wall of logos; the chosen one's work shows beside it.
// Every description stays in the page, stacked, so switching never shifts
// the layout and all of it is there for search engines.
export default function WorkWall({ projects }: { projects: Experience[] }) {
  const [active, setActive] = useState(0);

  return (
    <div className="work-wall">
      <div className="work-tiles" role="group" aria-label="Choose a team">
        {projects.map((project, index) => (
          <button
            key={project.name}
            type="button"
            className="work-tile"
            aria-pressed={active === index}
            aria-controls="work-detail"
            onClick={() => setActive(index)}
            style={brandStyle(project)}
          >
            <span className="work-logo">
              <Image src={project.logo} alt="" width={128} height={128} />
            </span>
            <span className="work-tile-name">{project.name}</span>
          </button>
        ))}
      </div>
      <div id="work-detail" className="work-details" aria-live="polite">
        {projects.map((project, index) => (
          <div
            key={project.name}
            className="work-detail"
            data-active={active === index}
            aria-hidden={active !== index}
          >
            <h3>{project.name}</h3>
            <ul className="work-tags" aria-label={`${project.name} focus`}>
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <p>{project.description}</p>
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="button button-secondary work-visit"
            >
              <span>
                Check project
                <span className="sr-only">
                  {` ${project.name} (opens in a new tab)`}
                </span>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
