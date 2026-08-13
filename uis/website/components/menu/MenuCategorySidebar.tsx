"use client";

import { useEffect, useState } from "react";

import type { MenuSectionData } from "@/lib/brasaland-menu";

interface MenuCategorySidebarProps {
  label: string;
  sections: MenuSectionData[];
}

export function MenuCategorySidebar({
  label,
  sections,
}: MenuCategorySidebarProps): React.JSX.Element {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const nodes = sections
      .map((section) => document.getElementById(section.id))
      .filter((node): node is HTMLElement => Boolean(node));

    if (nodes.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0.1, 0.25, 0.5],
      },
    );

    for (const node of nodes) {
      observer.observe(node);
    }

    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav className="menu-category-sidebar" aria-label={label}>
      <p className="menu-category-sidebar-label">{label}</p>
      <ul className="menu-category-nav-list">
        {sections.map((section) => {
          const active = section.id === activeId;
          return (
            <li key={section.id}>
              <a
                className={
                  active ? "menu-category-link menu-category-link-active" : "menu-category-link"
                }
                href={`#${section.id}`}
                aria-current={active ? "true" : undefined}
              >
                {section.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
