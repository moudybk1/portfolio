import Image from "next/image";
import type { CSSProperties } from "react";

type Experience = {
  name: string;
  logo: string;
  brand: string;
  // How much of the tile the mark fills; wide or round marks need more.
  logoSize?: string;
  description: string;
  tags: string[];
};

// Every team at a glance: logo, name and focus, then what the work was.
export default function WorkList({ projects }: { projects: Experience[] }) {
  return (
    <ul className="work-list">
      {projects.map((project) => (
        <li
          key={project.name}
          className="work-item"
          style={
            {
              "--brand": project.brand,
              "--logo-size": project.logoSize,
            } as CSSProperties
          }
        >
          <span className="work-logo">
            <Image src={project.logo} alt="" width={96} height={96} />
          </span>
          <div className="work-name">
            <h3>{project.name}</h3>
            <ul className="work-tags" aria-label={`${project.name} focus`}>
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </div>
          <p className="work-description">{project.description}</p>
        </li>
      ))}
    </ul>
  );
}
